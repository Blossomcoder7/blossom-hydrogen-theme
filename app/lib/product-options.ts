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
