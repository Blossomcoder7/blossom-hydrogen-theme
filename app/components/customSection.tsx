import { Link, useRouteLoaderData } from "react-router";
import type { StorefrontShop } from "~/lib/storefront-shop";



export function CustomSection() {
  const { shopInfo } = useRouteLoaderData("root") as {
    shopInfo: StorefrontShop;
  };

  return (
    <section className="px-margin w-full pt-6" aria-labelledby="custom-section-heading">
      <h2 id="custom-section-heading" className="type-heading-lg mb-4">
        Welcome to {shopInfo.name}
      </h2>
      <p className="type-body-lg text-on-surface-secondary mb-6">
        Explore our collection of products and find something you love!
      </p>
      <Link
        to="/collections"
        className="inline-block rounded bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-accent"
      >
        Browse Collections
      </                    Link>
    </section>
  );
}
export default function Section() {
  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <article className="rounded-lg border p-6">
        <h2 className="text-lg font-semibold">Block One</h2>
        <p className="mt-2 text-sm opacity-75">A concise description for the first block.</p>
      </article>

      <article className="rounded-lg border p-6">
        <h2 className="text-lg font-semibold">Block Two</h2>
        <p className="mt-2 text-sm opacity-75">A concise description for the second block.</p>
      </article>

      <article className="rounded-lg border p-6">
        <h2 className="text-lg font-semibold">Block Three</h2>
        <p className="mt-2 text-sm opacity-75">A concise description for the third block.</p>
      </article>
    </section>
  );
}
