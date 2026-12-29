import { Link } from "react-router";

import {
  closeMobileNavDrawer,
  MOBILE_NAV_DRAWER_ID,
  openDialogFallback,
  openDialogFromLinkClick,
  SEARCH_DRAWER_ID,
} from "~/lib/cart-drawer";
import type { NavItem } from "~/lib/navigation";

import { CountrySelector } from "./CountrySelector";

const LINK_CLASS =
  "min-h-touch-target text-on-surface flex items-center rounded-sm text-xl font-normal no-underline hover:opacity-70 motion-safe:transition-opacity";

export function MobileNav({ navigation }: { navigation: readonly NavItem[] }) {
  return (
    <dialog
      id={MOBILE_NAV_DRAWER_ID}
      className="drawer-left bg-surface text-on-surface"
      aria-labelledby="mobile-nav-title"
      data-testid="mobile-nav"
      closedby="any"
    >
      <div className="flex h-full flex-col">
        <div className="min-h-touch-target relative flex shrink-0 items-center px-4 py-1">
          <span
            className="text-on-surface pointer-events-none absolute left-1/2 -translate-x-1/2 text-sm font-medium"
            id="mobile-nav-title"
            aria-live="polite"
          >
            Menu
          </span>
          <button
            type="button"
            commandfor={MOBILE_NAV_DRAWER_ID}
            command="close"
            className="button-icon focus-visible:outline-accent ms-auto inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
            aria-label="Close"
            onClick={() => closeMobileNavDrawer()}
          >
            <img src="/icons/icon-x.svg" alt="" className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <nav aria-label="Main navigation">
            <ul role="list" className="flex flex-col">
              {navigation.map((item) => (
                <li key={item.title}>
                  <Link to={item.to} className={LINK_CLASS} onClick={() => closeMobileNavDrawer()}>
                    {item.title}
                  </Link>
                  {item.columns.map((column) => (
                    <details key={column.title} className="ps-4">
                      <summary className="min-h-touch-target flex cursor-pointer items-center">
                        {column.title}
                      </summary>
                      <ul role="list" className="ps-4">
                        {column.links.map((link) => (
                          <li key={link.to}>
                            <Link
                              to={link.to}
                              className="min-h-touch-target flex items-center text-inherit no-underline"
                              onClick={() => closeMobileNavDrawer()}
                            >
                              {link.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ))}
                </li>
              ))}
              <li>
                <Link
                  to="/search"
                  className={LINK_CLASS}
                  onClick={(event) => {
                    closeMobileNavDrawer();
                    openDialogFromLinkClick(event, SEARCH_DRAWER_ID);
                  }}
                >
                  Search
                </Link>
              </li>
              <li>
                <Link to="/account" className={LINK_CLASS} onClick={() => closeMobileNavDrawer()}>
                  Account
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <CountrySelector className="shrink-0 p-4" />
      </div>
    </dialog>
  );
}

export function MobileNavTrigger() {
  return (
    <button
      type="button"
      commandfor={MOBILE_NAV_DRAWER_ID}
      command="show-modal"
      className="button-icon focus-visible:outline-accent inline-flex h-11 w-11 cursor-pointer items-center justify-center gap-2 rounded font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
      aria-label="Menu"
      aria-controls={MOBILE_NAV_DRAWER_ID}
      aria-haspopup="dialog"
      data-testid="nav-trigger"
      onClick={() => openDialogFallback(MOBILE_NAV_DRAWER_ID)}
    >
      <span className="h-[7px] w-7 border-y-[1.5px] border-current" aria-hidden="true" />
    </button>
  );
}
