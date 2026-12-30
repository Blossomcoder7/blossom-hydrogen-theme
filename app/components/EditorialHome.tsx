import { useState, type CSSProperties } from "react";
import { Link } from "react-router";

import { ButtonMetal } from "~/components/ButtonMetal";
import type { ProductCardData } from "~/components/ProductCard";
import type { HomeHeroData } from "~/lib/home-hero";
import { formatPrice } from "~/lib/money";

/** The collection's name across the page, over a row of frames that open on load. */
export function EditorialHero({
  hero,
  products,
}: {
  hero: HomeHeroData;
  products: readonly ProductCardData[];
}) {
  const frames = products.slice(0, 4);
  const middle = Math.ceil(frames.length / 2);

  return (
    <section className="ed-hero px-margin" aria-labelledby="hero-heading">
      <h2
        id="hero-heading"
        className="ed-title"
        style={{ "--chars": hero.heading.length } as CSSProperties}
      >
        <span>{hero.heading}</span>
      </h2>
      <div className="ed-frames">
        {frames.slice(0, middle).map((product) => (
          <Frame key={product.id} product={product} />
        ))}
        <div className="ed-frame-main">
          {hero.image ? (
            <img src={hero.image.url} alt={hero.image.altText ?? ""} fetchPriority="high" />
          ) : null}
        </div>
        {frames.slice(middle).map((product) => (
          <Frame key={product.id} product={product} />
        ))}
      </div>
      <div className="ed-hero-foot">
        {hero.description ? (
          <p className="max-w-prose wrap-anywhere whitespace-pre-line">{hero.description}</p>
        ) : null}
        <Link to={hero.to} className="button-primary">
          <ButtonMetal />
          Shop now
        </Link>
      </div>
    </section>
  );
}

function Frame({ product }: { product: ProductCardData }) {
  // The second photo, so the hero does not repeat the product grid below it.
  const image = product.images.nodes[1] ?? product.featuredImage;
  return (
    <Link to={`/products/${product.handle}`} className="ed-frame">
      <span className="ed-photo">{image ? <img src={image.url} alt="" /> : null}</span>
      <span>{product.title}</span>
    </Link>
  );
}

/** Large product names; pointing at one wipes its photo into view. */
export function CloserLook({ products }: { products: readonly ProductCardData[] }) {
  const [active, setActive] = useState(0);
  if (products.length < 2) return null;

  return (
    <section className="ed-look px-margin" aria-labelledby="look-heading">
      <div className="ed-stage" aria-hidden="true">
        {products.map((product, index) =>
          product.featuredImage ? (
            <img
              key={product.id}
              src={product.featuredImage.url}
              alt=""
              loading="lazy"
              data-active={index === active || undefined}
            />
          ) : null,
        )}
      </div>
      <div className="ed-list">
        <h2 id="look-heading">A closer look</h2>
        <ul role="list">
          {products.map((product, index) => (
            <li key={product.id}>
              <Link
                to={`/products/${product.handle}`}
                data-active={index === active || undefined}
                onPointerEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
              >
                {product.featuredImage ? (
                  <img src={product.featuredImage.url} alt="" loading="lazy" />
                ) : null}
                <span className="ed-name">{product.title}</span>
                <span>{formatPrice(product.priceRange.minVariantPrice)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
