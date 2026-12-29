import { useLayoutEffect, useState } from "react";

import "~/site-loader.css";

// Long enough for the name to fill once, short enough not to keep anyone waiting.
const MIN_MS = 1700;
const MAX_MS = 4000;
const LEAVE_MS = 900;

/**
 * Runs before the first paint. The loader shows whenever the site is opened or refreshed, but not
 * for full page loads from inside the site, such as switching country.
 */
export const SITE_LOADER_SCRIPT = `if(document.referrer.startsWith(location.origin+"/")&&performance.getEntriesByType("navigation")[0]?.type!=="reload")window.siteLoaded=document.documentElement.dataset.siteLoaded="1"`;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Frosted glass over the page while it opens. The stylesheet clears it if scripts never run. */
export function SiteLoader() {
  const [phase, setPhase] = useState<"loading" | "leaving" | "gone">("loading");

  // Before paint, and from a flag React cannot clear, so it never flashes when React rebuilds the page.
  useLayoutEffect(() => {
    if ("siteLoaded" in window) {
      setPhase("gone");
      return;
    }
    let active = true;
    const photo = document.querySelector<HTMLImageElement>(".ed-banner-slide img");
    const ready = Promise.allSettled([photo?.decode(), document.fonts.ready, pause(MIN_MS)]);
    void Promise.race([ready, pause(MAX_MS)]).then(async () => {
      if (!active) return;
      setPhase("leaving");
      await pause(LEAVE_MS);
      if (active) setPhase("gone");
    });
    return () => {
      active = false;
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <div className="site-loader" data-leaving={phase === "leaving" || undefined}>
      <p className="sr-only" role="status">
        Loading
      </p>
      <span className="site-loader-name" aria-hidden="true">
        blossom
      </span>
    </div>
  );
}
