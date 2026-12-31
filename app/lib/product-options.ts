type Option = { name: string; optionValues: readonly { name: string }[] };

/** "Available in 4 sizes and 2 colors"; null for a product without options. */
export function availabilityLabel(options: readonly Option[]): string | null {
  const parts = options
    // Shopify gives a product without options one "Title" option holding "Default Title".
    .filter(({ optionValues }) => optionValues[0] && optionValues[0].name !== "Default Title")
    .map(({ name, optionValues: { length } }) => {
      const noun = name.toLowerCase();
      return `${length} ${noun}${length === 1 || noun.endsWith("s") ? "" : "s"}`;
    });
  return parts.length > 0 ? `Available in ${new Intl.ListFormat("en").format(parts)}` : null;
}

/**
 * The variant to show once `chosen[changed]` has been clicked: the exact combination, or the
 * first one in stock with the clicked value when that combination is missing or sold out.
 */
export function pickVariant<V extends { available: boolean; values: readonly string[] }>(
  variants: readonly V[],
  chosen: readonly string[],
  changed: number,
): V | undefined {
  const inStock = variants.filter((variant) => variant.available);
  return (
    inStock.find(({ values }) => values.every((value, i) => value === chosen[i])) ??
    inStock.find(({ values }) => values[changed] === chosen[changed])
  );
}
