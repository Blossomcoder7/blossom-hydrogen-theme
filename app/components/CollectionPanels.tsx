import { gql, type StorefrontApi } from "@shopify/hydrogen";
import type { CSSProperties } from "react";
import { Link } from "react-router";

import { ButtonMetal } from "~/components/ButtonMetal";
import { photoSrcSet } from "~/lib/images";
import { picture } from "~/lib/runway-looks";

const MAX_PANELS = 5;

export const COLLECTION_PANEL_FRAGMENT = gql(`
  fragment CollectionPanel on Collection {
    handle
    title
    description
    image {
      url(transform: { maxWidth: 1600 })
      altText
    }
  }
`);

const COLLECTION_PANEL_SHAPE_QUERY = gql(
  `query CollectionPanelShape { collections(first: 1) { nodes { ...CollectionPanel } } }`,
  [COLLECTION_PANEL_FRAGMENT],
);

type CollectionPanelData = StorefrontApi.ResultOf<
  typeof COLLECTION_PANEL_SHAPE_QUERY
>["collections"]["nodes"][number];

type Panel = {
  title: string;
  text: string;
  to: string;
  image?: string;
  srcSet?: string;
  alt: string;
  tone?: string;
};

/** Shown until a collection in the store has an image. */
const DEMO: Panel[] = [
  ["Run", "#3f4145"],
  ["Gym", "#8d8b89"],
  ["Pilates", "#b08d7c"],
  ["Swimwear", "#6f8791"],
  ["Casual", "#4a6f9c"],
].map(([title, tone], index) => ({
  title,
  tone,
  text: "Sit comfortably, feel at home!",
  to: "/collections",
  image: picture(`look${index + 1}-model.webp`),
  alt: "",
}));

/** Overlapping collection cards: the hovered one widens while the others give way. */
export function CollectionPanels({ collections }: { collections: readonly CollectionPanelData[] }) {
  const fromStore = collections
    // "Look 1", "Look 2" and so on belong to the runway.
    .filter(({ title, image }) => image && !/^look \d+/i.test(title))
    .slice(0, MAX_PANELS)
    .map(({ title, description, handle, image }): Panel => ({
      title,
      text: description,
      to: `/collections/${handle}`,
      image: image?.url,
      srcSet: image ? photoSrcSet(image.url) : undefined,
      alt: image?.altText ?? "",
    }));
  const panels = fromStore.length > 0 ? fromStore : DEMO;

  return (
    <section className="ed-panels" aria-label="Featured collections">
      <ul role="list" style={{ "--count": panels.length } as CSSProperties}>
        {panels.map(({ title, text, to, image, srcSet, alt, tone }) => (
          <li key={title} data-demo={tone ? true : undefined} style={{ backgroundColor: tone }}>
            <Link to={to}>
              {image ? (
                <img
                  src={image}
                  srcSet={srcSet}
                  sizes="(min-width: 48rem) 50vw, 100vw"
                  alt={alt}
                  loading="lazy"
                />
              ) : null}
              <div className="ed-panel-text">
                <h3>{title}</h3>
                {text ? <p>{text}</p> : null}
                <span className="ed-panel-button button-primary button-light" aria-hidden="true">
                  <ButtonMetal />
                  Shop now
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
