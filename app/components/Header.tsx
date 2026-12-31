import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

import { useCart } from "~/lib/cart";
import { CART_DRAWER_ID, openDialogFromLinkClick, SEARCH_DRAWER_ID } from "~/lib/cart-drawer";
import type { NavItem } from "~/lib/navigation";

import { BackButton } from "./AppShell";
import { CountrySelector } from "./CountrySelector";
import { MobileNav, MobileNavTrigger } from "./MobileNav";
import { ThemeToggle } from "./ThemeToggle";

import "~/header.css";

function cartCountLabel(count: number) {
  return count === 1 ? "Cart (1 item)" : `Cart (${count} items)`;
}

function liveCartCountLabel(count: number) {
  return count === 1 ? "1 item in cart" : `${count} items in cart`;
}

function displayCount(count: number) {
  return count > 99 ? "99+" : String(count);
}

// Outside /cart the count fills in after the first browser load, so the live region stays silent
// until the shopper changes the count, instead of announcing the loaded count on every page. A
// change made during the load counts: the first loaded count already includes it.
function useCartCountAnnouncement(totalQuantity: number, loading: boolean): string {
  const mountedQuantity = useRef(totalQuantity);
  const loadedQuantity = useRef<number | null>(null);
  const changedDuringLoad = useRef(false);
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    if (loading) {
      if (totalQuantity !== mountedQuantity.current) changedDuringLoad.current = true;
      return;
    }
    if (loadedQuantity.current === null) {
      loadedQuantity.current = totalQuantity;
      if (changedDuringLoad.current) setChanged(true);
    } else if (totalQuantity !== loadedQuantity.current) {
      setChanged(true);
    }
  }, [loading, totalQuantity]);
  return changed ? liveCartCountLabel(totalQuantity) : "";
}

const hasPanel = (item: NavItem) => item.columns.length > 0 || item.cards.length > 0;

export function Header({ navigation }: { navigation: readonly NavItem[] }) {
  const totalQuantity = useCart((state) => state.data.totalQuantity);
  // During the first load the count covers only changes made so far, so show none.
  const loading = useCart((state) => state.loading);
  const cartCountAnnouncement = useCartCountAnnouncement(totalQuantity, loading);

  const [openIndex, setOpenIndex] = useState(-1);
  const close = () => setOpenIndex(-1);
  const { pathname } = useLocation();

  return (
    <header
      className="site-header"
      data-open={openIndex >= 0 || undefined}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") close();
      }}
      onBlur={(event) => {
        // Focus moved to something outside the header, not to nothing (a click on plain text).
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || openIndex < 0) return;
        event.currentTarget.querySelector<HTMLElement>("[aria-expanded=true]")?.focus();
        close();
      }}
    >
      <div className="site-header-row">
        <div className="flex lg:hidden">
          {pathname === "/" ? null : <BackButton />}
          <MobileNavTrigger />
        </div>
        <nav aria-label="Main navigation" className="max-lg:hidden">
          <ul role="list" className="site-header-menu">
            {navigation.map((item, index) => (
              <li
                key={item.title}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setOpenIndex(hasPanel(item) ? index : -1);
                }}
              >
                {hasPanel(item) ? (
                  <button
                    type="button"
                    className="site-header-link"
                    aria-expanded={openIndex === index}
                    aria-controls={`mega-menu-${index}`}
                    onClick={(event) => {
                      // A mouse has already opened it by hovering, so its click must not close it.
                      const byMouse =
                        "pointerType" in event.nativeEvent &&
                        event.nativeEvent.pointerType === "mouse";
                      setOpenIndex(!byMouse && openIndex === index ? -1 : index);
                    }}
                  >
                    {item.title}
                    <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" aria-hidden="true">
                      <path d="M1.5 4 6 8.5 10.5 4" />
                    </svg>
                  </button>
                ) : (
                  <Link to={item.to} className="site-header-link">
                    {item.title}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <Link to="/" className="site-header-logo">
          Blossom
        </Link>

        <div className="site-header-tools">
          <CountrySelector className="max-xl:hidden" />
          <ThemeToggle />
          <Link
            to="/search"
            aria-label="Search"
            aria-controls={SEARCH_DRAWER_ID}
            aria-haspopup="dialog"
            data-testid="search-trigger"
            onClick={(event) => openDialogFromLinkClick(event, SEARCH_DRAWER_ID)}
          >
            <img src="/icons/icon-search.svg" alt="" aria-hidden="true" />
          </Link>
          <Link to="/account" aria-label="Account" className="site-header-account">
            <img src="/icons/icon-user.svg" alt="" aria-hidden="true" />
          </Link>
          <Link
            to="/cart"
            aria-label={loading ? "Cart" : cartCountLabel(totalQuantity)}
            aria-controls={CART_DRAWER_ID}
            aria-haspopup="dialog"
            data-testid="cart-trigger"
            onClick={(event) => openDialogFromLinkClick(event, CART_DRAWER_ID)}
          >
            <img src="/icons/icon-cart.svg" alt="" aria-hidden="true" />
            {!loading && totalQuantity > 0 ? (
              <span className="site-header-count">{displayCount(totalQuantity)}</span>
            ) : null}
          </Link>
          <span aria-live="polite" aria-atomic="true" className="sr-only">
            {cartCountAnnouncement}
          </span>
        </div>
      </div>

      {navigation.map((item, index) =>
        hasPanel(item) ? (
          <MegaMenu
            key={item.title}
            id={`mega-menu-${index}`}
            item={item}
            open={openIndex === index}
            onNavigate={close}
          />
        ) : null,
      )}
      <MobileNav navigation={navigation} />
    </header>
  );
}

function MegaMenu({
  id,
  item,
  open,
  onNavigate,
}: {
  id: string;
  item: NavItem;
  open: boolean;
  onNavigate: () => void;
}) {
  return (
    <div id={id} className="mega-menu" data-open={open || undefined} inert={!open}>
      <div className="mega-menu-columns">
        {item.columns.map((column) => (
          <div key={column.title}>
            <Link to={column.to} className="mega-menu-heading" onClick={onNavigate}>
              {column.title}
            </Link>
            <ul role="list">
              {column.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} onClick={onNavigate}>
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {item.cards.slice(0, 2).map((card) => (
        <Link key={card.to} to={card.to} className="mega-menu-card" onClick={onNavigate}>
          <img src={card.image.url} alt="" loading="lazy" />
          <span className="mega-menu-card-label font-special">{card.label}</span>
          <span className="mega-menu-card-title">{card.title}</span>
        </Link>
      ))}
    </div>
  );
}
