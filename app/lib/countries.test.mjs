import assert from "node:assert/strict";
import { test } from "node:test";

import { searchCountries } from "./countries.ts";

const country = (name, isoCode, currency) => ({
  name,
  isoCode,
  currency: { isoCode: currency, symbol: "" },
});
const countries = [
  country("American Samoa", "AS", "USD"),
  country("Canada", "CA", "CAD"),
  country("Curaçao", "CW", "ANG"),
];
const search = (term) => searchCountries(countries, term).map(({ isoCode }) => isoCode);

test("searches countries", () => {
  assert.deepEqual(search(" "), ["AS", "CA", "CW"]);
  assert.deepEqual(search("can"), ["CA", "AS"]);
  assert.deepEqual(search("curacao"), ["CW"]);
  assert.deepEqual(search("usd"), ["AS"]);
  assert.deepEqual(search("zzz"), []);
});
