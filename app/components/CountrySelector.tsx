import { getLocalizedHref } from "@shopify/hydrogen";
import type { CountryCode } from "@shopify/hydrogen/storefront-api-types";
import { useEffect, useRef, useState } from "react";
import { createPath, useLocation, useRouteLoaderData } from "react-router";

import {
  closeDialog,
  closeMobileNavDrawer,
  COUNTRY_DRAWER_ID,
  openDialogFallback,
} from "~/lib/cart-drawer";
import { searchCountries } from "~/lib/countries";
import { i18n } from "~/lib/shop";
import type { loader as rootLoader } from "~/root";

import "~/header.css";

const TITLE_ID = "country-drawer-title";

/** Shows the country and currency, and opens the drawer that changes them. */
export function CountrySelector({ className = "" }: { className?: string }) {
  const country = useRouteLoaderData<typeof rootLoader>("root")?.country;
  if (!country) return null;

  return (
    <div className={className}>
      <button
        type="button"
        className="country-label"
        commandfor={COUNTRY_DRAWER_ID}
        command="show-modal"
        aria-haspopup="dialog"
        onClick={() => {
          closeMobileNavDrawer();
          openDialogFallback(COUNTRY_DRAWER_ID);
        }}
      >
        <span className="sr-only">Country and currency: </span>
        <Flag isoCode={country.isoCode} /> {country.name} ({country.currency.isoCode}{" "}
        {country.currency.symbol})
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M1.5 4 6 8.5 10.5 4" />
        </svg>
      </button>
    </div>
  );
}

/** Picks the country, and with it the currency. The countries come from Shopify Markets. */
export function CountryDrawer() {
  const rootData = useRouteLoaderData<typeof rootLoader>("root");
  const path = createPath(useLocation());
  const [term, setTerm] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  // Browser only: 237 links in the HTML of every page would weigh it down.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!rootData) return null;
  const { country: current, countries } = rootData;
  const others = countries.filter(({ isoCode }) => isoCode !== current.isoCode);
  const results = mounted ? searchCountries([current, ...others], term) : [];

  return (
    <dialog
      id={COUNTRY_DRAWER_ID}
      className="drawer-right country-drawer"
      aria-labelledby={TITLE_ID}
      closedby="any"
      onClose={() => {
        setTerm("");
        listRef.current?.scrollTo(0, 0);
      }}
    >
      <div className="country-drawer-body">
        <header>
          <div>
            <h2 id={TITLE_ID}>Choose your country</h2>
            <p>Prices and checkout follow it.</p>
          </div>
          <button
            type="button"
            commandfor={COUNTRY_DRAWER_ID}
            command="close"
            className="country-drawer-close"
            aria-label="Close"
            onClick={() => closeDialog(COUNTRY_DRAWER_ID)}
          >
            <img src="/icons/icon-x.svg" alt="" className="size-5" aria-hidden="true" />
          </button>
        </header>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (term.trim()) listRef.current?.querySelector("a")?.click();
          }}
        >
          <img src="/icons/icon-search.svg" alt="" className="size-5" aria-hidden="true" />
          <input
            // React's autoFocus only focuses on mount; the dialog looks for the attribute.
            ref={(input) => input?.setAttribute("autofocus", "")}
            type="search"
            autoComplete="off"
            aria-label="Search country or currency"
            placeholder="Search country or currency"
            value={term}
            onChange={(event) => setTerm(event.currentTarget.value)}
            onKeyDown={(event) => {
              // Chromium spends the first Escape on clearing a type=search input.
              if (event.key !== "Escape") return;
              event.preventDefault();
              closeDialog(COUNTRY_DRAWER_ID);
            }}
          />
        </form>
        <p role="status" className={term && results.length === 0 ? "country-drawer-empty" : "sr-only"}>
          {!term
            ? ""
            : results.length === 0
              ? `No country matches “${term}”`
              : `${results.length} found`}
        </p>
        <ul ref={listRef} role="list">
          {results.map((country) => (
            <li key={country.isoCode}>
              {/* A plain <a>: prices, cart and Shopify's scripts need a full page load to switch. */}
              <a
                href={getLocalizedHref(path, {
                  i18n,
                  locale: { language: "EN", country: country.isoCode as CountryCode },
                })}
                aria-current={country.isoCode === current.isoCode ? "true" : undefined}
              >
                <Flag isoCode={country.isoCode} />
                <span>{country.name}</span>
                <span>
                  {country.currency.isoCode} {country.currency.symbol}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}

/** The flag emoji is the country's two letters, shifted. */
function Flag({ isoCode }: { isoCode: string }) {
  const flag = isoCode.replace(/[A-Z]/g, (letter) =>
    String.fromCodePoint(letter.charCodeAt(0) + 0x1f1a5),
  );
  return <span aria-hidden="true">{flag}</span>;
}
