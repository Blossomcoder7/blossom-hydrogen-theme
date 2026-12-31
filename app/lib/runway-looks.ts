import { gql, type StorefrontApi } from "@shopify/hydrogen";

export type RunwayVariant = {
  id: string;
  /** One value per option, in the order of the piece's options. */
  values: string[];
  available: boolean;
  cents: number;
  compareAtCents: number;
  image?: string;
};

export type RunwayPiece = {
  title: string;
  detail: string;
  href: string;
  image?: string;
  /** Empty for a product without options. */
  options: { name: string; values: { name: string; color?: string; image?: string }[] }[];
  variants: RunwayVariant[];
};

export type RunwayLook = {
  name: string;
  note: string;
  model: string;
  alt: string;
  /** The color of the light behind the model. */
  tone?: string;
  pieces: RunwayPiece[];
};

export const RUNWAY_PRODUCT_FRAGMENT = gql(`
  fragment RunwayProduct on Product {
    id
    handle
    title
    description
    featuredImage {
      url(transform: { maxWidth: 1000 })
    }
    options {
      name
      optionValues {
        name
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
      }
    }
    variants(first: 100) {
      nodes {
        id
        availableForSale
        image {
          url(transform: { maxWidth: 1000 })
        }
        selectedOptions {
          name
          value
        }
        price {
          amount
        }
        compareAtPrice {
          amount
        }
      }
    }
  }
`);

const RUNWAY_PRODUCT_SHAPE_QUERY = gql(
  `query RunwayProductShape { products(first: 1) { nodes { ...RunwayProduct } } }`,
  [RUNWAY_PRODUCT_FRAGMENT],
);

type RunwayProduct = StorefrontApi.ResultOf<
  typeof RUNWAY_PRODUCT_SHAPE_QUERY
>["products"]["nodes"][number];

/** A Shopify collection named "Look 1", "Look 2" and so on. */
type RunwayCollection = {
  title: string;
  description: string;
  image: { url: string; altText: string | null } | null;
  products: { nodes: readonly RunwayProduct[] };
};

const FILES = "https://cdn.shopify.com/s/files/1/1017/6862/6495/files";
const gids = (...ids: number[]) => ids.map((id) => `gid://shopify/Product/${id}`);

/** The looks on the homepage, until the store has "Look 1", "Look 2"... collections. */
const LOOKS = [
  {
    name: "Alpine",
    model: `${FILES}/Ivory_Alpine_Skier_in_Full_Gear.png?v=1798707118`,
    alt: "Skier in an ivory jacket and ski bibs, standing on ivory skis",
    tone: "#a9c9e6",
    products: gids(15765998108991, 15766005154111, 15766007873855),
  },
  {
    name: "Forest",
    model: `${FILES}/Forest_Green_Snowboarder_with_Charcoal_Board.png?v=1798707647`,
    alt: "Snowboarder in a forest green jacket and charcoal bibs, holding a charcoal board",
    tone: "#7fae8c",
    products: gids(15766044574015, 15766051225919, 15766055354687),
  },
  {
    name: "Ember",
    model: `${FILES}/Snowboard_Model_with_Geometric_Board-2.png?v=1798708009`,
    alt: "Snowboarder in a burnt orange jacket and navy trousers, holding a geometric board",
    tone: "#f0a077",
    products: gids(15766095462719, 15766098870591, 15766103261503),
  },
];

export const LOOK_PRODUCT_IDS = LOOKS.flatMap(({ products }) => products);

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

function toPiece(product: RunwayProduct): RunwayPiece {
  // Shopify gives a product without options one "Title" option holding "Default Title".
  const options = product.options.filter(
    ({ optionValues }) => optionValues[0]?.name !== "Default Title",
  );
  return {
    title: product.title,
    detail: firstWords(product.description, 11),
    href: `/products/${product.handle}`,
    image: product.featuredImage?.url,
    options: options.map(({ name, optionValues }) => ({
      name,
      values: optionValues.map(({ name: value, swatch }) => ({
        name: value,
        color: swatch?.color ?? undefined,
        image: swatch?.image?.previewImage?.url,
      })),
    })),
    variants: product.variants.nodes.map((variant) => ({
      id: variant.id,
      values: options.map(
        ({ name }) => variant.selectedOptions.find((option) => option.name === name)?.value ?? "",
      ),
      available: variant.availableForSale,
      cents: toCents(variant.price.amount),
      compareAtCents: toCents(variant.compareAtPrice?.amount ?? 0),
      image: variant.image?.url,
    })),
  };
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
      pieces: products.nodes.map(toPiece),
    };
  });
}

/** LOOKS with their products; one that is no longer for sale here is left out. */
export function looksFromProducts(products: readonly RunwayProduct[]): RunwayLook[] {
  return LOOKS.flatMap(({ products: ids, ...look }) => {
    const pieces = ids.flatMap((id) => products.find((product) => product.id === id) ?? []);
    return pieces.length > 0 ? { ...look, note: "", pieces: pieces.map(toPiece) } : [];
  });
}

// Stand-in pictures for the collection panels. A missing folder is fine.
const pictures = import.meta.glob<string>("../assets/runway/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export const picture = (file: string) => pictures[`../assets/runway/${file}`];
