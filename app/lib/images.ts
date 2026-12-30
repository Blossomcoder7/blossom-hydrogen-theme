const WIDTHS = [240, 480, 720, 1080, 1600];

/** Sizes of a Shopify CDN photo, so that a phone downloads a small one. Use it with `sizes`. */
export function photoSrcSet(url: string): string {
  return WIDTHS.map((width) => {
    const sized = new URL(url);
    sized.searchParams.set("width", String(width));
    return `${sized.href} ${width}w`;
  }).join(", ");
}
