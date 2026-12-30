import {
  getSupportedLocales,
  gql,
  type StorefrontApi,
  type StorefrontClient,
} from "@shopify/hydrogen";

import type { Country } from "~/lib/countries";
import { buildNavigation, type NavItem } from "~/lib/navigation";
import { i18n } from "~/lib/shop";
import { normalizeStorefrontShop, type StorefrontShop } from "~/lib/storefront-shop";

export const ROOT_LAYOUT_QUERY = gql(`
  query RootLayout($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    shop {
      id
      name
      primaryDomain {
        url
      }
      brand {
        logo {
          alt
          image {
            url
            altText
            width
            height
          }
        }
      }
      paymentSettings {
        acceptedCardBrands
        supportedDigitalWallets
      }
    }
    menu(handle: "main-menu") {
      items {
        title
        url
        items {
          title
          url
          resource {
            __typename
            ... on Collection {
              image {
                url(transform: { maxWidth: 800 })
                altText
              }
            }
            ... on Product {
              featuredImage {
                url(transform: { maxWidth: 800 })
                altText
              }
            }
          }
          items {
            title
            url
          }
        }
      }
    }
    collections(first: 12) {
      nodes {
        handle
        title
      }
    }
    products(first: 8, sortKey: CREATED_AT, reverse: true) {
      nodes {
        handle
        title
        featuredImage {
          url(transform: { maxWidth: 800 })
          altText
        }
      }
    }
    localization {
      country {
        name
        isoCode
        currency {
          isoCode
          symbol
        }
      }
      availableCountries {
        name
        isoCode
        currency {
          isoCode
          symbol
        }
      }
    }
  }
`);

export type RootLayoutQueryResult = StorefrontApi.ResultOf<typeof ROOT_LAYOUT_QUERY>;

type RootLayoutLoaderData = {
  shopId: string;
  shopInfo: StorefrontShop;
  // Browse events carry no price, so shopify.js reads their currency from
  // window.Shopify.currency.active. The cart tracker only sets that once a cart exists,
  // so the bootstrap needs it up front.
  currency: string;
  navigation: NavItem[];
  collections: { handle: string; title: string }[];
  country: Country;
  countries: Country[];
};

// Leaves out a country Shopify may add before this app has a URL for it.
const servedCountries = new Set<string>(getSupportedLocales(i18n).map(({ country }) => country));

export async function loadRootLayout(
  storefrontClient: Pick<StorefrontClient, "graphql">,
): Promise<RootLayoutLoaderData> {
  const layoutResult = await storefrontClient.graphql(ROOT_LAYOUT_QUERY);

  if (layoutResult.errors) {
    console.error(
      `Root layout query failed: ${layoutResult.errors.map(({ message }) => message).join("\n")}`,
    );
  }

  // Upstream error details are logged above, not exposed through the boundary.
  if (!layoutResult.data) throw new Error("Root layout data is unavailable.");

  const { shop, localization } = layoutResult.data;
  return {
    shopId: shop.id,
    shopInfo: normalizeStorefrontShop(shop),
    currency: localization.country.currency.isoCode,
    navigation: buildNavigation(layoutResult.data),
    // Shopify's built-in "Home page" collection is not one to browse.
    collections: layoutResult.data.collections.nodes.filter(({ handle }) => handle !== "frontpage"),
    country: localization.country,
    countries: localization.availableCountries
      .filter(({ isoCode }) => servedCountries.has(isoCode))
      .sort((a, b) => a.name.localeCompare(b.name, "en")),
  };
}
