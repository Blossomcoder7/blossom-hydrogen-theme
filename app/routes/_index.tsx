import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, type RefObject } from "react";
import { Link, useRouteLoaderData } from "react-router";

import {
  CollectionCard,
  COLLECTION_CARD_FRAGMENT,
  type CollectionCardData,
} from "~/components/CollectionCard";
import { HomeHero } from "~/components/HomeHero";
import { ProductCard, PRODUCT_CARD_FRAGMENT, type ProductCardData } from "~/components/ProductCard";
import { selectHomeHero } from "~/lib/home-hero";
import { storefrontClientContext } from "~/lib/storefront";
import {
  FALLBACK_SHOP_NAME,
  formatPageTitle,
  getShopNameFromRootMatch,
} from "~/lib/storefront-shop";
import type { loader as rootLoader } from "~/root";

import type { Route } from "./+types/_index";

const HOME_QUERY = gql(
  `
    query Home($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
      products(first: 8, sortKey: CREATED_AT, reverse: true) {
        nodes {
          ...ProductCard
        }
      }
      collections(first: 3) {
        nodes {
          ...CollectionCard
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
  [PRODUCT_CARD_FRAGMENT, COLLECTION_CARD_FRAGMENT],
);

export function meta({ matches }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  return [
    { title: formatPageTitle("Home", shopName) },
    {
      name: "title",
      content: `Shop new arrivals and featured categories at ${shopName}.`,
    },
  ];
}

export const loader = withStorefrontRateLimit(async ({ context }: Route.LoaderArgs) => {
  const storefrontClient = context.get(storefrontClientContext);
  const { data } = await storefrontClient.graphql(HOME_QUERY);

  // New arrivals: the most recently created products (by creation date, not
  // publication date), newest first, in the order the Storefront API returns.
  const featuredProducts: ProductCardData[] = data?.products.nodes ?? [];
  const featuredCollections: CollectionCardData[] = data?.collections.nodes ?? [];
  // The hero features the most recently updated collection, independent of the
  // category list above.
  const heroCollections = data?.heroCollections.nodes ?? [];

  return {
    featuredProducts,
    featuredCollections,
    heroCollections,
  };
});

function NewArrivals({ products }: { products: readonly ProductCardData[] }) {
  return (
    <section
      className="w-full overflow-hidden pt-24 pb-16"
      aria-labelledby="new-arrivals-heading"
      data-bloom-showcase
    >
      <div className="max-w-page px-margin mx-auto mb-10 flex items-end justify-between gap-4">
        <h2 id="new-arrivals-heading" className="type-heading-xl">
          New arrivals for Blossom
        </h2>
        <Link
          to="/collections"
          className="min-h-touch-target text-on-surface focus-visible:outline-accent inline-flex items-center rounded-sm text-sm font-normal underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          See all collections
        </Link>
      </div>

      {products.length > 0 ? (
        <ul role="list" className="bloom-showcase-track px-margin" data-bloom-track>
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

const MARQUEE_WORDS = ["Freshly picked", "Made to keep", "Blossom Products", "New every season"];

function Marquee() {
  // Two copies so the -50% loop is seamless.
  return (
    <div className="bloom-marquee" aria-hidden="true">
      <div className="bloom-marquee-track" data-bloom-marquee>
        {[...MARQUEE_WORDS, ...MARQUEE_WORDS].map((word, i) => (
          <span key={i}>{word}</span>
        ))}
      </div>
    </div>
  );
}

function ShopByCategory({ collections }: { collections: readonly CollectionCardData[] }) {
  return (
    <section className="w-full py-12" aria-labelledby="category-heading">
      <h2 id="category-heading" className="type-heading-xl max-w-page px-margin mx-auto mb-8">
        Shop by category
      </h2>
      {collections.length > 0 ? (
        <ul
          role="list"
          className="max-w-page px-margin mx-auto grid grid-cols-1 gap-6 md:grid-cols-3"
        >
          {collections.map((collection) => (
            <li key={collection.handle} className="bloom-category" data-bloom-parallax>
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

  const mainRef = useRef<HTMLElement>(null);
  useHomeScrollMotion(mainRef);

  return (
    <main ref={mainRef} className="flex-1" id="main-content" tabIndex={-1}>
      <HomeHero hero={hero} />
      <Marquee />
      <NewArrivals products={loaderData.featuredProducts} />
      <ShopByCategory collections={loaderData.featuredCollections} />
    </main>
  );
}

/** Scroll-driven motion for the homepage. Runs only in the browser and only
 * when the visitor has not asked for reduced motion. */
function useHomeScrollMotion(scope: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!scope.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(scope.current);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Hero image opens out from an inset window as the page scrolls.
      const frame = scope.current?.querySelector("[data-bloom-frame]");
      if (frame) {
        gsap
          .timeline({
            scrollTrigger: { trigger: frame, start: "top 90%", end: "top 10%", scrub: 0.6 },
          })
          .fromTo(
            frame,
            { clipPath: "inset(8% 10% round 1.25rem)" },
            { clipPath: "inset(0% 0% round 1.25rem)", ease: "none" },
          )
          .fromTo(frame.querySelector("img"), { scale: 1.25 }, { scale: 1, ease: "none" }, 0);
      }

      // Marquee loops on its own and speeds up with scroll velocity.
      const marquee = gsap.to("[data-bloom-marquee]", {
        xPercent: -50,
        duration: 28,
        ease: "none",
        repeat: -1,
      });
      ScrollTrigger.create({
        onUpdate: (self) => {
          const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 4);
          gsap.to(marquee, { timeScale: boost, duration: 0.2, overwrite: true });
          gsap.to(marquee, { timeScale: 1, duration: 1, delay: 0.2 });
        },
      });

      // Category images drift slower than the page.
      gsap.utils.toArray<HTMLElement>("[data-bloom-parallax] img").forEach((img) => {
        gsap.fromTo(
          img,
          { yPercent: -8, scale: 1.18 },
          {
            yPercent: 8,
            ease: "none",
            scrollTrigger: { trigger: img, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });
    });

    // Desktop only: pin new arrivals and slide the row sideways.
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 64rem)", () => {
      const section = scope.current?.querySelector<HTMLElement>("[data-bloom-showcase]");
      const track = section?.querySelector<HTMLElement>("[data-bloom-track]");
      if (!section || !track) return;
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
    });

    return () => mm.revert();
  }, [scope]);
}
