import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSearch } from "../src/lib/influence/format";

test("search normalization folds case, accents, apostrophes, and punctuation", () => {
  assert.equal(normalizeSearch("  Pàul   GRAHAM, "), "paul graham");
  assert.equal(normalizeSearch("Anduril’s"), normalizeSearch("anduril's"));
  assert.equal(normalizeSearch("wright-brothers"), "wright brothers");
  assert.equal(normalizeSearch("Edward O. Thorp"), "edward o thorp");
  assert.equal(normalizeSearch("?!"), "");
});
