export type Country = {
  name: string;
  isoCode: string;
  currency: { isoCode: string; symbol: string };
};

// Lets "curacao" find Curaçao.
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Countries matching a name, country code or currency code. Names that start with the term lead. */
export function searchCountries(countries: readonly Country[], term: string): Country[] {
  const query = fold(term.trim());
  if (!query) return [...countries];
  const leads = countries.filter(({ name }) => fold(name).startsWith(query));
  const others = countries.filter(
    (country) =>
      !leads.includes(country) &&
      (fold(country.name).includes(query) ||
        fold(country.isoCode) === query ||
        fold(country.currency.isoCode) === query),
  );
  return [...leads, ...others];
}
