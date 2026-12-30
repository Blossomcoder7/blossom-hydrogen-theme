import assert from "node:assert/strict";
import { test } from "node:test";

import { availabilityLabel } from "./product-options.ts";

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
