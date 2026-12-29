import Lenis from "lenis";
import { useEffect } from "react";

import "lenis/dist/lenis.css";

/** Gliding page scroll for mouse wheels and trackpads. Touch screens keep their own scrolling. */
export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.1, // lower glides longer
      anchors: true,
      respectReducedMotion: true,
      stopInertiaOnNavigate: true,
      // An open cart, menu or search drawer scrolls by itself while the page stays still.
      prevent: () => document.querySelector("dialog[open]") !== null,
    });
    return () => lenis.destroy();
  }, []);

  return null;
}
