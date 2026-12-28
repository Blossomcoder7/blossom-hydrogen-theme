import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { useCart } from "~/lib/cart";
import { CART_DRAWER_ID, openDialogFromLinkClick } from "~/lib/cart-drawer";
import type { StorefrontShop } from "~/lib/storefront-shop";

import { MobileNav, MobileNavTrigger } from "./MobileNav";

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

export function Header({ shopInfo }: { shopInfo: StorefrontShop }) {
  const totalQuantity = useCart((state) => state.data.totalQuantity);
  // During the first load the count covers only changes made so far, so show none.
  const loading = useCart((state) => state.loading);
  const cartCountAnnouncement = useCartCountAnnouncement(totalQuantity, loading);

  return (
    // Tinted like the runway, so it looks see-through there and stays readable over everything else.
    <header className="sticky top-0 z-40 border-b border-[#111113]/16 bg-[#e5e5ea]/80 font-[Archivo_Variable] text-[#111113] backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-[clamp(16px,2.6vw,44px)]">
        <Link
          to="/"
          className="focus-visible:outline-accent text-[25px] leading-none font-extrabold text-inherit uppercase no-underline [font-stretch:75%] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Blossom
        </Link>

        <div className="flex items-center gap-4">
          <Link
            to="/cart"
            className="min-h-touch-target focus-visible:outline-accent inline-flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.08em] text-inherit uppercase no-underline [font-stretch:125%] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            aria-label={loading ? "Cart" : cartCountLabel(totalQuantity)}
            aria-controls={CART_DRAWER_ID}
            aria-haspopup="dialog"
            data-testid="cart-trigger"
            onClick={(event) => openDialogFromLinkClick(event, CART_DRAWER_ID)}
          >
            Bag
            <span className="grid h-[22px] min-w-[22px] place-items-center bg-[#a3201b] px-1 tracking-normal text-white">
              {loading ? "" : displayCount(totalQuantity)}
            </span>
          </Link>
          <MobileNavTrigger />
          <span aria-live="polite" aria-atomic="true" className="sr-only">
            {cartCountAnnouncement}
          </span>
        </div>
      </div>
      <MobileNav />
    </header>
  );
}
