import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";
import { Link, useRouteLoaderData } from "react-router";

import { AppHomeTop } from "~/components/AppShell";
import { Banner } from "~/components/Banner";
import {
  CollectionCard,
  COLLECTION_CARD_FRAGMENT,
  type CollectionCardData,
} from "~/components/CollectionCard";
import { COLLECTION_MARQUEE_FRAGMENT, CollectionMarquee } from "~/components/CollectionMarquee";
import { COLLECTION_PANEL_FRAGMENT, CollectionPanels } from "~/components/CollectionPanels";
import { CloserLook, EditorialHero } from "~/components/EditorialHome";
import { JUST_ARRIVED_FRAGMENT, JustArrived } from "~/components/JustArrived";
import { ProductCard, PRODUCT_CARD_FRAGMENT, type ProductCardData } from "~/components/ProductCard";
import { Runway } from "~/components/Runway";
import { selectHomeHero } from "~/lib/home-hero";
import {
  LOOK_PRODUCT_IDS,
  looksFromCollections,
  looksFromProducts,
  RUNWAY_PRODUCT_FRAGMENT,
} from "~/lib/runway-looks";
import { storefrontClientContext } from "~/lib/storefront";
import {
  FALLBACK_SHOP_NAME,
  formatPageTitle,
  getShopNameFromRootMatch,
} from "~/lib/storefront-shop";
import type { loader as rootLoader } from "~/root";

import type { Route } from "./+types/_index";

import "~/editorial.css";

/**
 * The collection behind "Just arrived": the last part of its address, /collections/<handle>.
 * While it is missing or empty, the section shows the newest products.
 */
const JUST_ARRIVED_COLLECTION = "just-arrived";

const HOME_QUERY = gql(
  `
    query Home(
      $country: CountryCode
      $language: LanguageCode
      $justArrived: String!
      $lookProducts: [ID!]!
    ) @inContext(country: $country, language: $language) {
      products(first: 8, sortKey: CREATED_AT, reverse: true) {
        nodes {
          ...ProductCard
          ...JustArrivedProduct
        }
      }
      justArrived: collection(handle: $justArrived) {
        handle
        products(first: 12) {
          nodes {
            ...JustArrivedProduct
          }
        }
      }
      collections(first: 3) {
        nodes {
          ...CollectionCard
        }
      }
      panels: collections(first: 50, sortKey: ID) {
        nodes {
          ...CollectionPanel
        }
      }
      marquee: collections(first: 20, sortKey: ID) {
        nodes {
          ...CollectionMarquee
        }
      }
      runwayLooks: collections(first: 8, query: "title:Look*", sortKey: TITLE) {
        nodes {
          title
          description
          image {
            url
            altText
          }
          products(first: 3) {
            nodes {
              ...RunwayProduct
            }
          }
        }
      }
      lookProducts: nodes(ids: $lookProducts) {
        ... on Product {
          ...RunwayProduct
        }
      }
      heroCollections: collections(first: 1, sortKey: UPDATED_AT, reverse: true) {
        nodes {
          title
          handle
          description
          image {
            url
            altText
          }
          products(first: 1) {
            nodes {
              featuredImage {
                url
                altText
              }
            }
          }
        }
      }
    }
  `,
  [
    PRODUCT_CARD_FRAGMENT,
    JUST_ARRIVED_FRAGMENT,
    COLLECTION_CARD_FRAGMENT,
    COLLECTION_PANEL_FRAGMENT,
    COLLECTION_MARQUEE_FRAGMENT,
    RUNWAY_PRODUCT_FRAGMENT,
  ],
);

export function meta({ matches }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  return [
    { title: formatPageTitle("Home", shopName) },
    {
      name: "description",
      content: `Shop new arrivals and featured categories at ${shopName}.`,
    },
  ];
}

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => {
  const storefrontClient = context.get(storefrontClientContext);
  const { data } = await storefrontClient.graphql(HOME_QUERY, {
    variables: { justArrived: JUST_ARRIVED_COLLECTION, lookProducts: LOOK_PRODUCT_IDS },
  });

  // New arrivals: the most recently created products (by creation date, not
  // publication date), newest first, in the order the Storefront API returns.
  const featuredProducts = data?.products.nodes ?? [];
  const featuredCollections: CollectionCardData[] = data?.collections.nodes ?? [];
  // The hero features the most recently updated collection, independent of the
  // category list above.
  const heroCollections = data?.heroCollections.nodes ?? [];

  const runwayCollections = data?.runwayLooks.nodes ?? [];
  const storeLooks = looksFromCollections(runwayCollections);

  const lookProducts = (data?.lookProducts ?? []).flatMap((node) =>
    node && "handle" in node ? node : [],
  );
  const justArrived = data?.justArrived?.products.nodes.length ? data.justArrived : null;

  return {
    looks: storeLooks.length > 0 ? storeLooks : looksFromProducts(lookProducts),
    justArrived,
    currency: featuredProducts[0]?.priceRange.minVariantPrice.currencyCode ?? "USD",
    featuredProducts,
    featuredCollections,
    panels: data?.panels.nodes ?? [],
    marquee: data?.marquee.nodes ?? [],
    heroCollections,
  };
});

function NewArrivals({ products }: { products: readonly ProductCardData[] }) {
  return (
    <section className="w-full pt-24" aria-labelledby="new-arrivals-heading">
      <div className="px-margin mb-5 flex items-end justify-between gap-4">
        <h2 id="new-arrivals-heading">New arrivals for Blossom</h2>
        <Link
          to="/collections"
          className="min-h-touch-target text-on-surface focus-visible:outline-accent inline-flex items-center gap-1 rounded-sm text-sm font-normal no-underline hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-opacity"
        >
          <span>Collections</span>
          <span
            className="inline-flex size-4 shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </span>
        </Link>
      </div>

      {products.length > 0 ? (
        <ul role="list" className="ed-rail">
          {products.map((product) => (
            <li key={product.handle}>
              <ProductCard product={product} context="collection" />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ShopByCategory({ collections }: { collections: readonly CollectionCardData[] }) {
  return (
    <section className="px-margin w-full pb-20" aria-labelledby="category-heading">
      <h2 id="category-heading" className="mb-5">
        Shop by category
      </h2>
      {collections.length > 0 ? (
        <ul role="list" className="ed-categories">
          {collections.map((collection) => (
            <li key={collection.handle}>
              <CollectionCard collection={collection} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const rootData = useRouteLoaderData<typeof rootLoader>("root");
  const hero = selectHomeHero(
    loaderData.heroCollections,
    rootData?.shopInfo.name ?? FALLBACK_SHOP_NAME,
  );

  return (
    <main className="editorial flex-1" id="main-content" tabIndex={-1}>
      <AppHomeTop categories={loaderData.panels} />
      <Banner />
      <JustArrived
        products={loaderData.justArrived?.products.nodes ?? loaderData.featuredProducts}
        viewAll={
          loaderData.justArrived ? `/collections/${loaderData.justArrived.handle}` : "/collections"
        }
      />
      <CollectionMarquee collections={loaderData.marquee} />
      <Runway looks={loaderData.looks} currency={loaderData.currency} />
      <CollectionPanels collections={loaderData.panels} />
      <EditorialHero hero={hero} products={loaderData.featuredProducts} />
      <NewArrivals products={loaderData.featuredProducts} />
      <CloserLook products={loaderData.featuredProducts.slice(4)} />
      <ShopByCategory collections={loaderData.featuredCollections} />
    </main>
  );
}
