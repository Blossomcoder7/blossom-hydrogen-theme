import {
  getSupportedLocales,
  gql,
  type StorefrontApi,
  type StorefrontClient,
} from "@shopify/hydrogen";

import type { Country } from "~/lib/countries";
import { buildNavigation, menuPath, type NavItem, type NavLink } from "~/lib/navigation";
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
      privacyPolicy {
        title
        url
      }
      refundPolicy {
        title
        url
      }
      shippingPolicy {
        title
        url
      }
      termsOfService {
        title
        url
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
    footerMenu: menu(handle: "footer") {
      items {
        title
        url
      }
    }
    popular: products(first: 5, sortKey: BEST_SELLING) {
      nodes {
        handle
        title
      }
    }
    collections(first: 50) {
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

export type FooterLinks = {
  collections: NavLink[];
  info: NavLink[];
  popular: NavLink[];
  /** The store's "Footer menu". */
  menu: NavLink[];
  privacyPolicy: string | null;
};

type RootLayoutLoaderData = {
  shopId: string;
  shopInfo: StorefrontShop;
  // Browse events carry no price, so shopify.js reads their currency from
  // window.Shopify.currency.active. The cart tracker only sets that once a cart exists,
  // so the bootstrap needs it up front.
  currency: string;
  navigation: NavItem[];
  collections: { handle: string; title: string }[];
  footerLinks: FooterLinks;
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

  const { shop, localization, footerMenu, popular } = layoutResult.data;
  // Shopify's built-in "Home page" collection and the runway's looks are not ones to browse.
  const collections = layoutResult.data.collections.nodes.filter(
    ({ handle, title }) => handle !== "frontpage" && !/^look \d+/i.test(title),
  );
  // Policies show up here once they are written in Shopify admin.
  const policies = [
    shop.shippingPolicy,
    shop.refundPolicy,
    shop.termsOfService,
    shop.privacyPolicy,
  ].flatMap((policy) => (policy ? [{ title: policy.title, to: policy.url }] : []));
  return {
    shopId: shop.id,
    shopInfo: normalizeStorefrontShop(shop),
    currency: localization.country.currency.isoCode,
    navigation: buildNavigation(layoutResult.data),
    collections,
    footerLinks: {
      collections: [
        ...collections
          .slice(0, 6)
          .map(({ handle, title }) => ({ title, to: `/collections/${handle}` })),
        { title: "All", to: "/collections" },
      ],
      info: [
        { title: "Contact", to: "/pages/contact" },
        { title: "Account", to: "/account" },
        ...policies,
      ],
      popular: popular.nodes.map(({ handle, title }) => ({ title, to: `/products/${handle}` })),
      menu: (footerMenu?.items ?? []).map(({ title, url }) => ({
        title,
        to: menuPath(url, shop.primaryDomain.url),
      })),
      privacyPolicy: shop.privacyPolicy?.url ?? null,
    },
    country: localization.country,
    countries: localization.availableCountries
      .filter(({ isoCode }) => servedCountries.has(isoCode))
      .sort((a, b) => a.name.localeCompare(b.name, "en")),
  };
}
