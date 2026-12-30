import assert from "node:assert/strict";
import test from "node:test";

import { photoSrcSet } from "./images.ts";

test("photoSrcSet replaces the width and keeps the rest of the URL", () => {
  const set = photoSrcSet("https://cdn.shopify.com/a.jpg?v=1&width=1000").split(", ");
  assert.equal(set[0], "https://cdn.shopify.com/a.jpg?v=1&width=240 240w");
  assert.equal(set.length, 5);
});
