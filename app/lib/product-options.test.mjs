import assert from "node:assert/strict";
import { test } from "node:test";

import { availabilityLabel, pickVariant } from "./product-options.ts";

const option = (name, ...values) => ({ name, optionValues: values.map((value) => ({ name: value })) });

test("describes the options of a product", () => {
  assert.equal(availabilityLabel([option("Title", "Default Title")]), null);
  assert.equal(availabilityLabel([]), null);
  assert.equal(availabilityLabel([option("Color", "Red")]), "Available in 1 color");
  assert.equal(
    availabilityLabel([option("Size", "S", "M"), option("Color", "Red", "Blue", "Tan")]),
    "Available in 2 sizes and 3 colors",
  );
});

test("picks the chosen variant, or one in stock with the clicked value", () => {
  const variant = (available, ...values) => ({ available, values });
  const redS = variant(true, "Red", "S");
  const redM = variant(false, "Red", "M");
  const blueM = variant(true, "Blue", "M");
  const all = [redS, redM, blueM];
  assert.equal(pickVariant(all, ["Blue", "M"], 0), blueM);
  assert.equal(pickVariant(all, ["Red", "M"], 0), redS);
  assert.equal(pickVariant(all, ["Red", "M"], 1), blueM);
  assert.equal(pickVariant(all, ["Green", "S"], 0), undefined);
});
