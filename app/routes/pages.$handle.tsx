import { gql, withStorefrontRateLimit } from "@shopify/hydrogen";

import { storefrontClientContext } from "~/lib/storefront";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/pages.$handle";

const PAGE_QUERY = gql(`
  query Page($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    page(handle: $handle) {
      title
      body
      seo {
        title
        description
      }
    }
  }
`);

export function meta({ loaderData, matches }: Route.MetaArgs) {
  if (!loaderData) return [];
  const { page } = loaderData;
  return [
    { title: formatPageTitle(page.seo?.title || page.title, getShopNameFromRootMatch(matches[0])) },
    { name: "description", content: page.seo?.description ?? "" },
  ];
}

export const loader = withStorefrontRateLimit(async ({ context, params }: Route.LoaderArgs) => {
  const { data, errors } = await context
    .get(storefrontClientContext)
    .graphql(PAGE_QUERY, { variables: { handle: params.handle } });
  if (errors) console.error("Page query failed:", errors);
  if (!data) throw new Error("Page data is unavailable.");
  if (!data.page) throw new Response("Not Found", { status: 404 });
  return { page: data.page };
});

export default function PageRoute({ loaderData: { page } }: Route.ComponentProps) {
  return (
    <main className="flex-1" id="main-content" tabIndex={-1}>
      <div className="max-w-page px-margin mx-auto w-full py-8 md:py-12">
        <h1 className="type-display text-on-surface mb-8">{page.title}</h1>
        {/* Written by the store's staff in Shopify admin. */}
        <div className="max-w-prose space-y-4" dangerouslySetInnerHTML={{ __html: page.body }} />
      </div>
    </main>
  );
}
