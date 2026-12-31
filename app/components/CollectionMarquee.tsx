import { gql, type StorefrontApi } from "@shopify/hydrogen";
import { useState, type CSSProperties } from "react";
import { Link } from "react-router";

import { ButtonMetal } from "~/components/ButtonMetal";
import { photoSrcSet } from "~/lib/images";

import "~/collection-marquee.css";

const MAX_COUNT = 250; // the most products that one request can count

export const COLLECTION_MARQUEE_FRAGMENT = gql(`
  fragment CollectionMarquee on Collection {
    handle
    title
    image {
      url
    }
    products(first: 250) {
      nodes {
        id
      }
    }
  }
`);

const COLLECTION_MARQUEE_SHAPE_QUERY = gql(
  `query CollectionMarqueeShape { collections(first: 1) { nodes { ...CollectionMarquee } } }`,
  [COLLECTION_MARQUEE_FRAGMENT],
);

type MarqueeCollection = StorefrontApi.ResultOf<
  typeof COLLECTION_MARQUEE_SHAPE_QUERY
>["collections"]["nodes"][number];

const backgrounds = import.meta.glob<string>("../assets/marquee/*.{webp,avif,jpg,jpeg,png}", {
  eager: true,
  import: "default",
  query: "?url",
});
const background = Object.values(backgrounds)[0];

const WORDS = ["Seasonal edits", "Everyday essentials"];

// Enough copies to cover a 4000px screen while one of them slides out. A pill is at least 230px.
const copiesFor = (count: number) => Math.ceil(4000 / (count * 230)) + 1;

const trackStyle = (copies: number, count: number) =>
  ({ "--copies": copies, "--seconds": `${count * 9}s` }) as CSSProperties;

function countLabel(count: number) {
  if (count >= MAX_COUNT) return `${MAX_COUNT}+ items`;
  return count === 1 ? "1 item" : `${count} items`;
}

/** Two rows of collections that glide in opposite directions, and stop under the mouse. */
export function CollectionMarquee({ collections }: { collections: readonly MarqueeCollection[] }) {
  // "Look 1", "Look 2" and so on belong to the runway.
  const shown = collections.filter(({ title, image }) => image && !/^look \d+/i.test(title));
  if (shown.length === 0) return null;

  const half = Math.ceil(shown.length / 2);
  const rows = [shown.slice(0, half), shown.slice(half)].filter((row) => row.length > 0);

  return (
    <section
      className="ed-marquee"
      aria-labelledby="collection-marquee-heading"
      data-photo={background ? true : undefined}
      style={background ? ({ "--photo": `url("${background}")` } as CSSProperties) : undefined}
    >
      <h2 id="collection-marquee-heading" className="sr-only">
        Shop our collections
      </h2>
      <div className="ed-marquee-words" aria-hidden="true">
        <div className="ed-marquee-track" style={trackStyle(6, 4)}>
          {Array.from({ length: 6 }, (_, copy) =>
            WORDS.map((word) => (
              <span key={`${copy}-${word}`}>
                {word}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinejoin="round">
                  <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z" />
                </svg>
              </span>
            )),
          )}
        </div>
      </div>
      <div className="ed-marquee-rows">
        {rows.map((row) => (
          <Row key={row[0].handle} collections={row} />
        ))}
      </div>
    </section>
  );
}

function Row({ collections }: { collections: readonly MarqueeCollection[] }) {
  const copies = copiesFor(collections.length);
  // Only the pill under the mouse gets the metal edge: each one is a WebGL canvas.
  const [hovered, setHovered] = useState("");

  return (
    <div className="ed-marquee-row">
      <div className="ed-marquee-track" style={trackStyle(copies, collections.length)}>
        {Array.from({ length: copies }, (_, copy) => (
          // The copies can be clicked, but keyboards and screen readers get each collection once.
          <ul key={copy} role="list" aria-hidden={copy > 0 || undefined}>
            {collections.map(({ handle, title, image, products }) => {
              const key = `${copy}-${handle}`;
              const count = products.nodes.length;
              return (
                <li key={handle}>
                  <Link
                    to={`/collections/${handle}`}
                    className="ed-marquee-pill"
                    tabIndex={copy > 0 ? -1 : undefined}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") setHovered(key);
                    }}
                    onPointerLeave={() => setHovered("")}
                  >
                    {hovered === key ? <ButtonMetal /> : null}
                    {image ? (
                      <img
                        src={image.url}
                        srcSet={photoSrcSet(image.url)}
                        sizes="10rem"
                        alt=""
                        loading="lazy"
                        draggable={false}
                      />
                    ) : null}
                    <span>
                      {count > 0 ? <small>{countLabel(count)}</small> : null}
                      {title}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </div>
  );
}
