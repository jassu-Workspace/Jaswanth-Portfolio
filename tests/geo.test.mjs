import { test } from "node:test";
import assert from "node:assert/strict";
import { GET } from "../api/geo.mjs";
const get = (headers) => GET(new Request("https://x.test/api/geo", { headers }));

test("returns only country and city", async () => {
  const response = get({
    "x-vercel-ip-country": "BR",
    "x-vercel-ip-city": "S%C3%A3o%20Paulo",
    "x-forwarded-for": "203.0.113.9",
    "x-vercel-ip-latitude": "-23.5",
  });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { country: "BR", city: "São Paulo" });
});
test("omits missing and badly encoded values", async () => {
  assert.deepEqual(await get({}).json(), {});
  assert.deepEqual(
    await get({ "x-vercel-ip-country": "IN", "x-vercel-ip-city": "%E0%A4%A" }).json(),
    { country: "IN" },
  );
});
