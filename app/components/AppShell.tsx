import { useEffect, useRef, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate, useRouteLoaderData } from "react-router";

import { openDialogFromLinkClick, SEARCH_DRAWER_ID } from "~/lib/cart-drawer";
import { photoSrcSet } from "~/lib/images";
import type { loader as rootLoader } from "~/root";

// The parts that only phones and tablets show. Their styles are in app-shell.css.

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Liquid glass tab bar at the bottom of the screen. */
export function AppTabs() {
  return (
    <nav aria-label="Tabs" className="app-tabs lg:hidden">
      {/* Bends the page behind the bar like thick glass. */}
      <svg className="app-glass" aria-hidden="true">
        <filter id="app-glass" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.008"
            numOctaves="2"
            seed="92"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="2" result="blurred" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="blurred"
            scale="70"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <NavLink to="/" end>
        <Icon>
          <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
        </Icon>
        Home
      </NavLink>
      <NavLink to="/collections">
        <Icon>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
        </Icon>
        Shop
      </NavLink>
      <NavLink
        to="/search"
        aria-haspopup="dialog"
        onClick={(event) => openDialogFromLinkClick(event, SEARCH_DRAWER_ID)}
      >
        <Icon>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </Icon>
        Search
      </NavLink>
      <NavLink to="/account">
        <Icon>
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20c.6-3.8 3.6-6 7.5-6s6.9 2.2 7.5 6" />
        </Icon>
        Account
      </NavLink>
    </nav>
  );
}

/** Goes to the previous page, or home when the visit started on this page. */
export function BackButton() {
  const navigate = useNavigate();
  return (
    <Link
      to="/"
      aria-label="Back"
      className="app-back"
      onClick={(event) => {
        // React Router counts the pages of this visit in history.state.idx.
        if (event.metaKey || event.ctrlKey || event.shiftKey || !window.history.state?.idx) return;
        event.preventDefault();
        void navigate(-1);
      }}
    >
      <Icon>
        <path d="m14.5 5-7 7 7 7" />
      </Icon>
    </Link>
  );
}

type Category = { handle: string; title: string; image: { url: string } | null };

/** Search field and category tiles at the top of the homepage. */
export function AppHomeTop({ categories }: { categories: readonly Category[] }) {
  return (
    <div className="app-home-top lg:hidden">
      <Link
        to="/search"
        className="app-search"
        aria-haspopup="dialog"
        onClick={(event) => openDialogFromLinkClick(event, SEARCH_DRAWER_ID)}
      >
        <img src="/icons/icon-search.svg" alt="" />
        Search products
      </Link>
      <nav aria-label="Categories">
        <ul role="list" className="app-categories">
          {categories.map(({ handle, title, image }) =>
            // "Look 1", "Look 2" and so on belong to the runway.
            image && handle !== "frontpage" && !/^look \d+/i.test(title) ? (
              <li key={handle}>
                <Link to={`/collections/${handle}`}>
                  <img
                    src={image.url}
                    srcSet={photoSrcSet(image.url)}
                    sizes="5rem"
                    alt=""
                    loading="lazy"
                  />
                  <span>{title}</span>
                </Link>
              </li>
            ) : null,
          )}
        </ul>
      </nav>
    </div>
  );
}

/** Row of collections to switch between, above the products. */
export function CollectionTabs() {
  const collections = useRouteLoaderData<typeof rootLoader>("root")?.collections ?? [];
  const row = useRef<HTMLUListElement>(null);
  const { pathname } = useLocation();

  // The button of the open collection can be beyond the edge of the screen.
  useEffect(() => {
    const list = row.current;
    const current = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && current) {
      list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
    }
  }, [pathname]);

  return (
    <nav aria-label="Collections" className="lg:hidden">
      <ul ref={row} role="list" className="app-chips">
        <li>
          <NavLink to="/collections" end>
            All
          </NavLink>
        </li>
        {collections.map(({ handle, title }) => (
          <li key={handle}>
            <NavLink to={`/collections/${handle}`}>{title}</NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
