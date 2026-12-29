import { defineShopifyI18n } from "@shopify/hydrogen";
import type { CountryCode } from "@shopify/hydrogen/storefront-api-types";
// ─────────────────────────────────────────────────────────────────────────────
// Store configuration.
//
// Mode is auto-detected per request (see `shouldUseMockShop` below):
//   • Real store — used automatically whenever a PRIVATE Storefront API token is
//     present. On Oxygen, a linked storefront injects PRIVATE_STOREFRONT_API_TOKEN,
//     PUBLIC_STORE_DOMAIN, and PUBLIC_STOREFRONT_ID; for local real-store dev set
//     them in `.env`. PUBLIC_STOREFRONT_ID is optional; without it, Shopify
//     analytics stay off.
//   • mock.shop — the tokenless fallback used when no token is present (so a
//     fresh deploy always renders), forced explicitly by MOCK_SHOP=1, and implied
//     by a mock.shop host in PUBLIC_STORE_DOMAIN. mock.shop is many stores, each
//     on its own host (directory search: https://mock.shop/llms.txt); PUBLIC_STORE_DOMAIN
//     picks one (e.g. pets.mock.shop), otherwise the default store at mock.shop.
//
// `storeDomain` below is the default used only when PUBLIC_STORE_DOMAIN is unset.
// It points at Shopify's public Hydrogen Preview store as an EXAMPLE — replace it
// or set PUBLIC_STORE_DOMAIN. (mock.shop is a different data source.)
// ─────────────────────────────────────────────────────────────────────────────
import type { ShopAnalytics, ShopifyScriptsShop } from "@shopify/hydrogen";

export const storefrontConfig = {
  storeDomain: "hydrogen-preview.myshopify.com", // ← default; or set PUBLIC_STORE_DOMAIN
} as const;

// Every country Shopify knows, except the default. Which of them the store sells to is set in
// Shopify admin, under Markets, and the country selector lists only those.
const COUNTRIES = `
  AC AD AE AF AG AI AL AM AN AO AR AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ
  BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM
  DO DZ EC EE EG EH ER ES ET FI FJ FK FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT
  GW GY HK HM HN HR HT HU ID IE IL IM IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW
  KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MK ML MM MN MO MQ MR MS MT MU MV
  MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PS PT PY QA
  RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TA TC TD TF
  TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VN VU WF WS XK YE YT
  ZA ZM ZW
`;

// India has the plain URLs. Every other country has its own prefix, such as `/en-ca`.
export const i18n = defineShopifyI18n({
  defaultLocale: { country: "IN", language: "EN" },
  routing: {
    type: "pathname",
    locales: COUNTRIES.trim()
      .split(/\s+/)
      .map((country) => ({ country: country as CountryCode, language: "EN" as const })),
  },
});

// Real store iff a private Storefront API token is available and the store isn't
// a mock.shop host; otherwise the tokenless mock.shop demo. MOCK_SHOP=1 forces
// mock (used by the gate + as the zero-config default).
export function shouldUseMockShop(
  env: Pick<Env, "MOCK_SHOP" | "PRIVATE_STOREFRONT_API_TOKEN" | "PUBLIC_STORE_DOMAIN">,
): boolean {
  return (
    env.MOCK_SHOP === "1" ||
    !env.PRIVATE_STOREFRONT_API_TOKEN ||
    isMockShopDomain(env.PUBLIC_STORE_DOMAIN)
  );
}

// mock.shop is a catalog of stores, not one store. The default store at mock.shop
// sells apparel basics. Find other store hosts using the search at https://mock.shop/llms.txt.
export const MOCK_SHOP_DOMAIN = "mock.shop";

export function isMockShopDomain(domain: string | undefined): domain is string {
  return domain === MOCK_SHOP_DOMAIN || Boolean(domain?.endsWith(`.${MOCK_SHOP_DOMAIN}`));
}

// Store domain for mock mode: a mock.shop host in PUBLIC_STORE_DOMAIN selects that
// store's catalog; anything else means the default store.
export function getMockShopDomain(env: Pick<Env, "PUBLIC_STORE_DOMAIN">): string {
  return isMockShopDomain(env.PUBLIC_STORE_DOMAIN) ? env.PUBLIC_STORE_DOMAIN : MOCK_SHOP_DOMAIN;
}

// Store domain for real-store mode: prefer the worker env (Oxygen injects
// PUBLIC_STORE_DOMAIN for a linked storefront), else the configured default.
export function getStoreDomain(env: Pick<Env, "PUBLIC_STORE_DOMAIN">): string {
  return env.PUBLIC_STORE_DOMAIN || storefrontConfig.storeDomain;
}

// Shop identity for Shopify scripts and analytics. The shop ID comes from the
// Storefront API, the storefront ID from PUBLIC_STOREFRONT_ID, and the domain is
// the one the storefront client queries. Only a real store with a storefront ID
// loads Shopify's analytics (`hydrogen` channel); otherwise events stay local
// (`headless`), and the empty script `storefrontId` means "none".
export type ShopIdentity = {
  scriptShop: ShopifyScriptsShop;
  analyticsShop: ShopAnalytics;
  shopifyAnalytics: boolean;
};

export function resolveShopIdentity(
  env: Pick<
    Env,
    "MOCK_SHOP" | "PRIVATE_STOREFRONT_API_TOKEN" | "PUBLIC_STORE_DOMAIN" | "PUBLIC_STOREFRONT_ID"
  >,
  shopId: string,
): ShopIdentity {
  if (shouldUseMockShop(env)) {
    return {
      scriptShop: { shopId, storefrontId: "", myshopifyDomain: getMockShopDomain(env) },
      analyticsShop: { shopId, channel: "headless" },
      shopifyAnalytics: false,
    };
  }

  const storefrontId = env.PUBLIC_STOREFRONT_ID ?? "";
  return {
    scriptShop: { shopId, storefrontId, myshopifyDomain: getStoreDomain(env) },
    analyticsShop: storefrontId
      ? { shopId, channel: "hydrogen", storefrontId }
      : { shopId, channel: "headless" },
    shopifyAnalytics: storefrontId !== "",
  };
}

// Use Shopify's default consent banner and Customer Privacy behavior.
export const analyticsConsent = {
  mode: "default-banner",
  country: "US",
  language: "EN",
} as const;

// Private Storefront API token for SSR requests. Read from the worker environment
// so a standalone clone supplies it via .env / Oxygen bindings. Never commit a
// real token.
export function getPrivateStorefrontToken(env: Pick<Env, "PRIVATE_STOREFRONT_API_TOKEN">): string {
  const token = env.PRIVATE_STOREFRONT_API_TOKEN;
  if (!token) {
    throw new Error(
      "PRIVATE_STOREFRONT_API_TOKEN is required for SSR requests against a real store. " +
        "Set it in your environment (see .env.example), or run with MOCK_SHOP=1 for the tokenless mock.shop demo.",
    );
  }
  return token;
}

// Buyer IP for private Storefront clients (Shopify uses it for bot/abuse
// signals). Returns the first trusted forwarded IP; falls back to localhost in
// development and throws in production when none is present.
const BUYER_IP_HEADERS = ["oxygen-buyer-ip", "cf-connecting-ip", "x-forwarded-for"] as const;
export const DEVELOPMENT_BUYER_IP = "127.0.0.1";

export function getBuyerIp(headers: Pick<Headers, "get">): string {
  for (const header of BUYER_IP_HEADERS) {
    const ip = headers.get(header)?.split(",")[0]?.trim();
    if (ip) return ip;
  }
  if (process.env.NODE_ENV !== "production") return DEVELOPMENT_BUYER_IP;
  throw new Error(`${BUYER_IP_HEADERS.join(", ")} is required for private Storefront API clients`);
}
