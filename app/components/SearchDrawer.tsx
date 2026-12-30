import {
  getPredictiveSearchItemUrl,
  getSearchLinkProps,
  getSearchResultUrl,
} from "@shopify/hydrogen";
import type { PredictiveSearchProductItem, PredictiveSearchState } from "@shopify/hydrogen";
import {
  PredictiveSearchProvider,
  usePredictiveSearch,
  usePredictiveSearchActions,
  usePredictiveSearchForm,
  ProductView,
  useLocale,
} from "@shopify/hydrogen/react";
import { useRef, type ReactNode } from "react";
import { Link, createPath, useHref, useLocation, useNavigate, useResolvedPath } from "react-router";
import type { NavigateOptions } from "react-router";

import { VoiceSearch } from "~/components/VoiceSearch";
import { SEARCH_DRAWER_ID, closeSearchDrawer } from "~/lib/cart-drawer";
import { formatPrice } from "~/lib/money";
import { describeSuggestions } from "~/lib/predictive-search";
import { routeTemplates } from "~/lib/route-templates";

const SEARCH_PAGE_PATH = "/search";
const TITLE_ID = "search-drawer-title";
const INPUT_ID = "search-drawer-query";
const RESULTS_ID = "search-drawer-results";

type Collections = readonly { handle: string; title: string }[];

/** Full-screen search over a dark glass background. */
export function SearchDrawer({ collections }: { collections: Collections }) {
  return (
    <PredictiveSearchProvider searchAction={SEARCH_PAGE_PATH} limit={8}>
      <SearchDialog collections={collections} />
    </PredictiveSearchProvider>
  );
}

/** Closes the drawer and opens the search page with the router. */
function useOpenSearchPage() {
  const navigate = useNavigate();
  const { pathPrefix } = useLocale();
  return (url: string, options?: NavigateOptions) => {
    closeSearchDrawer();
    // The router adds the country prefix that the URL already has.
    return navigate(url.slice(pathPrefix.length), options);
  };
}

function SearchDialog({ collections }: { collections: Collections }) {
  const openSearchPage = useOpenSearchPage();
  const { clear, search } = usePredictiveSearchActions();
  const { formProps, register } = usePredictiveSearchForm();
  const inputRef = useRef<HTMLInputElement>(null);
  const searchFor = (term: string) => {
    if (inputRef.current) inputRef.current.value = term;
    search(term);
  };

  return (
    <dialog
      id={SEARCH_DRAWER_ID}
      className="search-overlay text-on-surface"
      aria-labelledby={TITLE_ID}
      data-testid="search-drawer"
      closedby="any"
      onClose={() => {
        // Assigning through the element keeps React's input value tracker in
        // sync. form.reset() bypasses it, so a later paste of the same term
        // would land on the stale tracked value and never fire onChange.
        if (inputRef.current) inputRef.current.value = "";
        clear();
      }}
    >
      <div className="mx-auto flex h-full max-w-5xl flex-col px-4 pt-20 sm:px-8 sm:pt-[12svh]">
        <div className="shrink-0">
          <h2 id={TITLE_ID} className="sr-only">
            Search
          </h2>
          <form
            {...formProps({
              className: "relative isolate",
              "aria-labelledby": TITLE_ID,
              onNavigate: openSearchPage,
            })}
          >
            <label htmlFor={INPUT_ID} className="sr-only">
              Search products
            </label>
            <span
              className="text-on-surface-secondary pointer-events-none absolute start-5 top-1/2 inline-flex size-6 -translate-y-1/2"
              aria-hidden="true"
            >
              <img src="/icons/icon-search.svg" alt="" className="size-6" />
            </span>
            <input
              ref={inputRef}
              {...register("query", {
                id: INPUT_ID,
                placeholder: "Search",
                "aria-controls": RESULTS_ID,
                // See-through, because the voice glow is behind the field.
                className: "h-16 w-full bg-white/10 ps-14 pe-16 text-lg",
                onKeyDown: (event) => {
                  // Chromium spends the first Escape on clearing a type=search
                  // input, which would stop the dialog's own Escape handling.
                  if (event.key !== "Escape") return;
                  event.preventDefault();
                  closeSearchDrawer();
                },
              })}
            />
            <VoiceSearch onTerm={searchFor} />
          </form>
          <button
            type="button"
            commandfor={SEARCH_DRAWER_ID}
            command="close"
            className="button-icon focus-visible:outline-accent absolute end-4 top-4 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
            aria-label="Close"
            onClick={() => closeSearchDrawer()}
          >
            <img src="/icons/icon-x.svg" alt="" className="size-5" aria-hidden="true" />
          </button>
        </div>
        <SearchSuggestions collections={collections} searchFor={searchFor} />
      </div>
    </dialog>
  );
}

const CHIP_CLASS =
  "border-border text-on-surface hover:bg-surface-secondary focus-visible:outline-accent min-h-touch-target inline-flex cursor-pointer items-center rounded-full border px-4 text-sm no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors";

type SearchSuggestionsProps = {
  collections: Collections;
  searchFor: (term: string) => void;
};

function SearchSuggestions({ collections, searchFor }: SearchSuggestionsProps) {
  const openSearchPage = useOpenSearchPage();
  const state = usePredictiveSearch();
  const { status, result, term } = state;
  const location = useLocation();
  const resultsUrl = getSearchResultUrl({ baseUrl: SEARCH_PAGE_PATH, term });
  const resultsHref = useHref(resultsUrl);
  const resultsPath = useResolvedPath(resultsUrl);
  // As a router Link does, replace the history entry for a link to the current URL, so Back
  // does not show the same results again.
  const replace = createPath(location) === createPath(resultsPath);

  return (
    <div
      id={RESULTS_ID}
      className="-mx-2 flex-1 overflow-y-auto px-2 py-8"
      aria-busy={status === "loading"}
    >
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {describeSuggestions(state)}
      </p>
      {status === "idle" && collections.length > 0 ? (
        <Chips title="Browse collections">
          {collections.map(({ handle, title }) => (
            <li key={handle}>
              <Link
                to={`/collections/${handle}`}
                className={CHIP_CLASS}
                onClick={() => closeSearchDrawer()}
              >
                {title}
              </Link>
            </li>
          ))}
        </Chips>
      ) : null}
      {result.items.queries.length > 0 ? (
        <Chips title="Suggestions">
          {result.items.queries.map(({ text }) => (
            <li key={text}>
              <button
                type="button"
                className={CHIP_CLASS}
                onClick={() => {
                  searchFor(text);
                  // The clicked suggestion may be gone from the new list.
                  document.getElementById(INPUT_ID)?.focus();
                }}
              >
                {text}
              </button>
            </li>
          ))}
        </Chips>
      ) : null}
      <SuggestionsBody status={status} result={result} />
      {term.length > 0 ? (
        <a
          {...getSearchLinkProps(resultsHref, {
            onNavigate: (url) => openSearchPage(url, { replace }),
          })}
          className="text-on-surface focus-visible:outline-accent mt-4 inline-flex min-h-11 items-center text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          View all results for “{term}”
        </a>
      ) : null}
    </div>
  );
}

function Chips({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h3 className="text-on-surface-secondary mb-3 text-sm">{title}</h3>
      <ul role="list" className="flex flex-wrap gap-2">
        {children}
      </ul>
    </section>
  );
}

type SuggestionsBodyProps = Pick<PredictiveSearchState, "status" | "result">;

function SuggestionsBody({ status, result }: SuggestionsBodyProps) {
  switch (status) {
    case "idle":
      return null;
    case "error":
      return (
        <p role="alert" className="text-critical text-sm">
          Suggestions are unavailable right now. Use the full search page instead.
        </p>
      );
    case "loading":
      if (result.items.products.length === 0) {
        return <p className="text-on-surface-secondary text-sm">Searching…</p>;
      }
      return <SuggestionList products={result.items.products} term={result.term} stale />;
    case "success":
      if (result.items.products.length === 0) {
        return <p className="text-on-surface-secondary text-sm">No results for “{result.term}”</p>;
      }
      return <SuggestionList products={result.items.products} term={result.term} />;
  }
}

type SuggestionListProps = {
  products: readonly PredictiveSearchProductItem[];
  term: string;
  stale?: boolean;
};

function SuggestionList({ products, term, stale = false }: SuggestionListProps) {
  return (
    <ul
      role="list"
      className={`grid grid-cols-2 gap-x-2 gap-y-4 md:grid-cols-4 ${stale ? "opacity-60" : ""}`}
    >
      {products.map((product) => (
        <li key={product.id}>
          <ProductView product={product} context="search" className="block">
            <SuggestionLink product={product} term={term} />
          </ProductView>
        </li>
      ))}
    </ul>
  );
}

function thumbnail(url: string) {
  const small = new URL(url);
  small.searchParams.set("width", "500");
  return small.href;
}

function SuggestionLink({ product, term }: { product: PredictiveSearchProductItem; term: string }) {
  const variant = product.selectedOrFirstAvailableVariant;
  const image = variant?.image ?? null;

  return (
    <Link
      to={getPredictiveSearchItemUrl(product, { routes: routeTemplates, term })}
      className="hover:bg-surface-secondary focus-visible:outline-accent flex flex-col gap-3 rounded-xl p-2 no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
      onClick={() => closeSearchDrawer()}
    >
      {image !== null ? (
        <img
          src={thumbnail(image.url)}
          alt={image.altText ?? ""}
          width={400}
          height={400}
          className="aspect-square w-full rounded-lg bg-white object-contain"
          loading="lazy"
        />
      ) : (
        <span className="bg-surface-secondary aspect-square w-full rounded-lg" aria-hidden="true" />
      )}
      <span className="flex min-w-0 flex-col">
        <span className="type-body-sm text-on-surface line-clamp-2 font-medium">
          {product.title}
        </span>
        {variant !== null ? (
          <span className="text-on-surface-secondary text-sm">{formatPrice(variant.price)}</span>
        ) : null}
      </span>
    </Link>
  );
}
