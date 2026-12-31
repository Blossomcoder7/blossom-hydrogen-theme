import { gql, type StorefrontApi } from "@shopify/hydrogen";
import { ProductView } from "@shopify/hydrogen/react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { useCart, useCartForm } from "~/lib/cart";
import { openCartDrawer } from "~/lib/cart-drawer";
import { photoSrcSet } from "~/lib/images";
import { compareMoney, formatPrice } from "~/lib/money";
import { availabilityLabel } from "~/lib/product-options";

export const JUST_ARRIVED_FRAGMENT = gql(`
  fragment JustArrivedProduct on Product {
    id
    handle
    title
    tags
    availableForSale
    requiresSellingPlan
    options {
      name
      optionValues {
        name
      }
    }
    slides: images(first: 5) {
      nodes {
        url(transform: { maxWidth: 1000 })
        altText
      }
    }
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
        currencyCode
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        amount
        currencyCode
      }
    }
    variants(first: 100) {
      nodes {
        id
        title
        availableForSale
      }
    }
  }
`);

const JUST_ARRIVED_SHAPE_QUERY = gql(
  `query JustArrivedShape { products(first: 1) { nodes { ...JustArrivedProduct } } }`,
  [JUST_ARRIVED_FRAGMENT],
);

export type JustArrivedProduct = StorefrontApi.ResultOf<
  typeof JUST_ARRIVED_SHAPE_QUERY
>["products"]["nodes"][number];

type Variant = JustArrivedProduct["variants"]["nodes"][number];

const SLIDE_MS = 1400;

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M12 3v18M3 12h18" />
    </svg>
  );
}

/** Adds one variant to the cart. Without children it is the round-cornered plus button. */
function AddVariant({
  variant,
  label,
  onAdd,
  children,
}: {
  variant: Variant;
  label: string;
  onAdd?: () => void;
  children?: string;
}) {
  const { formProps, register } = useCartForm();
  // Until the cart has loaded, adding would hide the shopper's other lines.
  const cartLoading = useCart((state) => state.loading);

  return (
    <form
      {...formProps({
        beforeSubmit: () => {
          onAdd?.();
          openCartDrawer();
        },
      })}
    >
      <input type="hidden" {...register("merchandiseId", { value: variant.id })} />
      <input type="hidden" {...register("quantity", { value: 1 })} />
      <button
        {...register("add")}
        className={children ? "ed-arrived-option" : "ed-arrived-add"}
        aria-label={label}
        disabled={cartLoading || !variant.availableForSale}
      >
        {children ?? <PlusIcon />}
      </button>
    </form>
  );
}

function QuickAdd({ product }: { product: JustArrivedProduct }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const variants = product.variants.nodes;

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  // A subscription-only product needs a plan, which is chosen on its own page.
  if (!product.availableForSale || product.requiresSellingPlan || !variants[0]) return null;

  if (variants.length === 1) {
    return (
      <div className="ed-arrived-quick">
        <AddVariant variant={variants[0]} label={`Add ${product.title} to cart`} />
      </div>
    );
  }

  return (
    <div
      ref={wrap}
      className="ed-arrived-quick"
      data-open={open || undefined}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        toggle.current?.focus();
      }}
    >
      {open ? (
        <div
          className="ed-arrived-options"
          role="group"
          aria-label={`Options for ${product.title}`}
        >
          {variants.map((variant) => (
            <AddVariant
              key={variant.id}
              variant={variant}
              label={`Add ${product.title}, ${variant.title}, to cart`}
              onAdd={() => setOpen(false)}
            >
              {variant.title}
            </AddVariant>
          ))}
        </div>
      ) : null}
      <button
        ref={toggle}
        type="button"
        className="ed-arrived-add"
        aria-label={`Choose an option for ${product.title}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <PlusIcon />
      </button>
    </div>
  );
}

function ArrivedCard({ product }: { product: JustArrivedProduct }) {
  const slides = product.slides.nodes;
  const [hovered, setHovered] = useState(false);
  const [slide, setSlide] = useState(0);

  // Hovering moves to the second photo at once, then on through the rest.
  useEffect(() => {
    if (!hovered || slides.length < 2) return;
    setSlide(1);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = still
      ? undefined
      : setInterval(() => setSlide((current) => (current + 1) % slides.length), SLIDE_MS);
    return () => {
      clearInterval(timer);
      setSlide(0);
    };
  }, [hovered, slides.length]);

  const price = product.priceRange.minVariantPrice;
  const compareAt = product.compareAtPriceRange.minVariantPrice;
  const available = availabilityLabel(product.options);
  const badge = !product.availableForSale
    ? "Sold out"
    : product.tags.some((tag) => /^pre-?order$/i.test(tag))
      ? "Pre-order"
      : null;

  return (
    <ProductView product={product} context="collection">
      <article
        className="ed-arrived-card"
        aria-label={product.title}
        onPointerEnter={(event) => setHovered(event.pointerType === "mouse")}
        onPointerLeave={() => setHovered(false)}
      >
        <div className="ed-arrived-media">
          <div className="ed-arrived-slides" style={{ transform: `translateX(-${slide * 100}%)` }}>
            {slides.map((image, index) => (
              <img
                key={image.url}
                src={image.url}
                srcSet={photoSrcSet(image.url)}
                sizes="(min-width: 64rem) 25vw, (min-width: 48rem) 30vw, 45vw"
                alt={index === 0 ? (image.altText ?? product.title) : ""}
                loading="lazy"
              />
            ))}
          </div>
          {badge ? <span className="ed-arrived-badge">{badge}</span> : null}
          <QuickAdd product={product} />
        </div>
        <h3>
          <Link to={`/products/${product.handle}`}>{product.title}</Link>
        </h3>
        <p>
          <span className="sr-only">Price: </span>
          {compareMoney(product.priceRange.maxVariantPrice, price) > 0 ? "From " : null}
          {formatPrice(price)}
          {compareMoney(compareAt, price) > 0 ? (
            <s>
              <span className="sr-only">Regular price: </span>
              {formatPrice(compareAt)}
            </s>
          ) : null}
        </p>
        {available ? <p className="ed-arrived-available">{available}</p> : null}
      </article>
    </ProductView>
  );
}

/** Product slider under the banner. */
export function JustArrived({
  products,
  viewAll,
}: {
  products: readonly JustArrivedProduct[];
  viewAll: string;
}) {
  const rail = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  const updateEnds = () => {
    const list = rail.current;
    if (!list) return;
    const start = list.scrollLeft <= 1;
    const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1;
    setEnds((now) => (now.start === start && now.end === end ? now : { start, end }));
  };

  useEffect(() => {
    updateEnds();
    window.addEventListener("resize", updateEnds);
    return () => window.removeEventListener("resize", updateEnds);
  }, []);

  if (products.length === 0) return null;

  const move = (direction: 1 | -1) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.current?.scrollBy({
      left: direction * rail.current.clientWidth,
      behavior: still ? "auto" : "smooth",
    });
  };

  return (
    <section className="ed-arrived" aria-labelledby="just-arrived-heading">
      <div className="ed-arrived-head">
        <h2 id="just-arrived-heading">Just arrived</h2>
        <Link to={viewAll}>View all</Link>
        <button
          type="button"
          aria-label="Previous products"
          aria-disabled={ends.start}
          onClick={() => move(-1)}
        >
          <img src="/icons/icon-chevron-left.svg" alt="" />
        </button>
        <button
          type="button"
          aria-label="Next products"
          aria-disabled={ends.end}
          onClick={() => move(1)}
        >
          <img src="/icons/icon-chevron-right.svg" alt="" />
        </button>
      </div>
      <ul ref={rail} role="list" className="ed-arrived-rail" onScroll={updateEnds}>
        {products.map((product) => (
          <li key={product.id}>
            <ArrivedCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
