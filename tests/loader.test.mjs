import { test } from "node:test";
import assert from "node:assert/strict";
import { waitForLoad } from "../src/lib/loader.mjs";

const timed = async (promise) => {
  const start = Date.now();
  await promise;
  return Date.now() - start;
};

test("an instant load still shows the loader for the minimum time", async () => {
  const ms = await timed(waitForLoad(Promise.resolve(), 60, 200));
  assert.ok(ms >= 55 && ms < 180, `took ${ms}`);
});

test("a load that never finishes, such as stuck fonts, stops at the maximum", async () => {
  const ms = await timed(waitForLoad(new Promise(() => {}), 20, 120));
  assert.ok(ms >= 115 && ms < 300, `took ${ms}`);
});

test("a failed load does not block the page", async () => {
  await waitForLoad(Promise.reject(new Error("font")), 10, 100);
});
