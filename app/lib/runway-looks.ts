export type RunwaySize = {
  /** The product variant's id; demo pieces have none and cannot be bought. */
  id?: string;
  label: string;
  available: boolean;
  cents: number;
  compareAtCents: number;
};

export type RunwayPiece = {
  title: string;
  detail: string;
  href?: string;
  image?: string;
  /** More than one product option (such as size and color): shown as one dropdown. */
  dropdown: boolean;
  sizes: RunwaySize[];
};

export type RunwayLook = {
  name: string;
  note: string;
  model: string;
  alt: string;
  pieces: RunwayPiece[];
};

type Money = { amount: string; currencyCode: string };
type Image = { url: string; altText: string | null };

/** A Shopify collection named "Look 1", "Look 2" and so on. */
export type RunwayCollection = {
  title: string;
  description: string;
  image: Image | null;
  products: {
    nodes: readonly {
      handle: string;
      title: string;
      description: string;
      featuredImage: { url: string } | null;
      options: readonly { name: string }[];
      variants: {
        nodes: readonly {
          id: string;
          title: string;
          availableForSale: boolean;
          price: Money;
          compareAtPrice: Money | null;
        }[];
      };
    }[];
  };
};

const toCents = (amount: string | number) => Math.round(Number(amount) * 100);

/** Like the original section, a price without trailing zeros: $280 or $48.50. */
export function formatCents(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    ...(cents % 100 === 0 ? { minimumFractionDigits: 0 } : {}),
  }).format(cents / 100);
}

function firstWords(text: string, count: number): string {
  const words = text.trim().split(/\s+/);
  return words.length > count ? `${words.slice(0, count).join(" ")}...` : words.join(" ");
}

/** The collection's picture is the model and its first three products are the pieces. */
export function looksFromCollections(collections: readonly RunwayCollection[]): RunwayLook[] {
  return collections.flatMap(({ title, description, image, products }) => {
    if (!/^look \d+/i.test(title) || !image || products.nodes.length === 0) return [];
    return {
      name: title,
      note: description.trim(),
      model: image.url,
      alt: image.altText ?? title,
      pieces: products.nodes.map((product) => ({
        title: product.title,
        detail: firstWords(product.description, 11),
        href: `/products/${product.handle}`,
        image: product.featuredImage?.url,
        dropdown: product.options.length > 1 || product.variants.nodes.length > 6,
        sizes: product.variants.nodes.map((variant) => ({
          id: variant.id,
          label: variant.title === "Default Title" ? "One size" : variant.title,
          available: variant.availableForSale,
          cents: toCents(variant.price.amount),
          compareAtCents: toCents(variant.compareAtPrice?.amount ?? 0),
        })),
      })),
    };
  });
}

// The section's demo pictures, once they are in app/assets/runway. A missing folder is fine.
const pictures = import.meta.glob<string>("../assets/runway/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export const picture = (file: string) => pictures[`../assets/runway/${file}`];

/** Shown until the store has its own looks. In `sizes`, * marks a sold-out size. */
export function demoLooks(): RunwayLook[] {
  return DEMO.flatMap(({ name, model, alt, pieces }) => {
    const modelUrl = picture(model);
    if (!modelUrl) return [];
    return {
      name,
      note: "Worn by her",
      model: modelUrl,
      alt,
      pieces: pieces.map(({ title, detail, image, price, compareAt = 0, sizes }) => ({
        title,
        detail,
        image: picture(image),
        dropdown: false,
        sizes: sizes.split(",").map((size) => ({
          label: size.replace("*", ""),
          available: !size.includes("*"),
          cents: toCents(price),
          compareAtCents: toCents(compareAt),
        })),
      })),
    };
  });
}

type DemoLook = {
  name: string;
  model: string;
  alt: string;
  pieces: {
    title: string;
    detail: string;
    image: string;
    price: number;
    compareAt?: number;
    sizes: string;
  }[];
};

const DEMO: DemoLook[] = [
  {
    name: "Sand",
    model: "look1-model.webp",
    alt: "Model in a sand linen blazer and wide trousers",
    pieces: [
      {
        title: "Oversized linen blazer",
        detail: "Cut a size up on purpose, with a soft shoulder and deep patch pockets.",
        image: "look1-a.webp",
        price: 280,
        sizes: "XS,S,M,L",
      },
      {
        title: "Wide linen trousers",
        detail: "High on the waist with two pleats, falling wide and straight to the floor.",
        image: "look1-b.webp",
        price: 190,
        sizes: "XS,S,M,L*",
      },
      {
        title: "Tan leather sandals",
        detail: "Two wide straps on a flat leather sole that softens with wear.",
        image: "look1-c.webp",
        price: 160,
        compareAt: 210,
        sizes: "37,38,39,40,41",
      },
    ],
  },
  {
    name: "Terracotta",
    model: "look2-model.webp",
    alt: "Model in a terracotta knit dress with a raffia tote",
    pieces: [
      {
        title: "Ribbed knit midi dress",
        detail: "A close ribbed column to mid-calf, with a high neck and a cut-away shoulder.",
        image: "look2-a.webp",
        price: 240,
        sizes: "XS,S,M,L",
      },
      {
        title: "Woven raffia tote",
        detail: "Hand-woven, unlined, and big enough for a towel and a book.",
        image: "look2-b.webp",
        price: 145,
        sizes: "One size",
      },
      {
        title: "Flat suede mules",
        detail: "A closed toe, an open back and no heel to speak of.",
        image: "look2-c.webp",
        price: 135,
        sizes: "37*,38,39,40,41",
      },
    ],
  },
  {
    name: "Ink",
    model: "look3-model.webp",
    alt: "Model in a black waistcoat and wide trousers",
    pieces: [
      {
        title: "Tailored waistcoat",
        detail: "Made to be worn alone, with a deep V and five covered buttons.",
        image: "look3-a.webp",
        price: 210,
        sizes: "XS,S,M,L",
      },
      {
        title: "Column trousers",
        detail: "A long clean line from a high waist, pressed with a single crease.",
        image: "look3-b.webp",
        price: 230,
        sizes: "XS,S,M,L",
      },
      {
        title: "Soft leather loafers",
        detail: "A classic penny loafer on a slightly heavier sole.",
        image: "look3-c.webp",
        price: 260,
        sizes: "37,38,39,40,41",
      },
    ],
  },
  {
    name: "Sky",
    model: "look4-model.webp",
    alt: "Model in a pale blue shirt and white jeans",
    pieces: [
      {
        title: "Oversized poplin shirt",
        detail: "A man's shirt in proportion, with a dropped shoulder and a long tail.",
        image: "look4-a.webp",
        price: 155,
        sizes: "XS,S,M,L",
      },
      {
        title: "Wide white jeans",
        detail: "Rigid white denim cut wide through the leg, sitting just above the hip.",
        image: "look4-b.webp",
        price: 175,
        compareAt: 220,
        sizes: "XS,S,M,L",
      },
      {
        title: "Leather belt bag",
        detail: "Worn at the waist or across the body, with one brass turn-lock.",
        image: "look4-c.webp",
        price: 195,
        sizes: "One size",
      },
    ],
  },
  {
    name: "Butter",
    model: "look5-model.webp",
    alt: "Model in a butter slip dress with a cream cardigan",
    pieces: [
      {
        title: "Bias-cut slip dress",
        detail: "Cut on the bias so it moves, with a cowl neck and fine straps.",
        image: "look5-a.webp",
        price: 220,
        sizes: "XS*,S,M,L",
      },
      {
        title: "Fine cotton cardigan",
        detail: "A fine knit with a deep V and shell buttons, good open or closed.",
        image: "look5-b.webp",
        price: 165,
        sizes: "XS,S,M,L",
      },
      {
        title: "Small shoulder bag",
        detail: "A small curved bag that sits under the arm on a fixed strap.",
        image: "look5-c.webp",
        price: 290,
        sizes: "One size",
      },
    ],
  },
];
