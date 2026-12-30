import { lazy, Suspense, useEffect, useState } from "react";

const MetalRing = lazy(() => import("./MetalRing"));

/**
 * The liquid metal edge of a main button. Put it first inside the button.
 * It is a layer behind the label, not a wrapper: metal-fx hides what it wraps until
 * WebGL has drawn, and removes its focus outline.
 */
export function ButtonMetal() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return mounted ? (
    <Suspense fallback={null}>
      <MetalRing />
    </Suspense>
  ) : null;
}
