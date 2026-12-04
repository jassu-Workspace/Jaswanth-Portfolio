import { test } from "node:test";
import assert from "node:assert/strict";
import { nextScale } from "../src/lib/quality.mjs";

test("slow frames lower resolution, but not below the floor", () => {
  assert.equal(nextScale(1, 30), 0.85);
  assert.equal(nextScale(0.5, 30), 0.5);
});

test("fast frames restore resolution, but not above 1", () => {
  assert.equal(nextScale(0.7, 16), 0.75);
  assert.equal(nextScale(1, 16), 1);
});

test("frames in the middle band keep resolution", () => {
  assert.equal(nextScale(0.85, 19), 0.85);
});
