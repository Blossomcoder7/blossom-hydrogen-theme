import {
  BEND,
  createInstance,
  isMetalFxSupported,
  MetalFx,
  setCursorLightConfig,
  useMetalBend,
} from "metal-fx";
import { useRef } from "react";

setCursorLightConfig({ cursor: false });

// metal-fx 2.0.11 shuts its renderer down with the last button on a page, and the late
// "context lost" event then stops the next page's buttons. This one never unmounts.
if (isMetalFxSupported()) {
  createInstance({
    hostCanvas: document.createElement("canvas"),
    cssWidth: 1,
    cssHeight: 1,
    cornerRadius: 0,
    kind: "pill",
    paused: true,
  });
}

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const bend = () => (still ? { ...BEND, enabled: false } : BEND);

/** Browser only: load it through ButtonMetal. */
export default function MetalRing() {
  const ref = useRef<HTMLDivElement>(null);
  useMetalBend(ref, bend);

  return (
    <MetalFx
      ref={ref}
      className="button-metal"
      aria-hidden="true"
      preset="chromatic"
      theme="dark"
      strength={0.9}
      ringCssPx={2}
      borderRadius={9999}
      innerShadow
      paused={still}
    >
      {null}
    </MetalFx>
  );
}
