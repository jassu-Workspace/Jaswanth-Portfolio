import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { GET } from "../api/admin.mjs";

const password = "482915";
const settings = {
  ADMIN_PASSWORD: password,
  POSTHOG_KEY: "phx_test_key",
  POSTHOG_PROJECT_ID: "123",
};
const totals = [
  ["total", "visitors", 4],
  ["total", "seconds", 520],
  ["total", "scroll", 0.62],
  ["link", "resume", 3],
  ["link", "email", 1],
  ["link", "email_draft", 1],
  ["source", "linkedin", 3],
  ["company", "acme", 2],
  ["place", "Pune|IN", 3],
  ["section", "ocr", 41],
  ["section", "vision", 12],
  ["demo", "mask", 2],
  ["device", "Mobile", 1],
];
const visits = [[1798020000, "IN", "Pune", "linkedin", "acme", 130, 1, ["ocr", "hero"]]];

// Replace the settings and PostHog for one test, and record each outgoing request.
function setup(t, { env = {}, reply } = {}) {
  const calls = [];
  for (const [name, value] of Object.entries({ ...settings, ...env })) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const { query, name } = JSON.parse(options.body);
    calls.push({ url: String(url), options, sql: query.query });
    if (reply) return reply(name);
    return Response.json({ results: name === "admin visits" ? visits : totals });
  });
  t.after(() => {
    for (const name of Object.keys(settings)) delete process.env[name];
  });
  return calls;
}
const open = (secret = password, path = "/admin") =>
  GET(
    new Request("https://x.test" + path, {
      headers: secret === null ? {} : { authorization: "Basic " + btoa("me:" + secret) },
    }),
  );

test("stays closed when a setting is missing or weak", async (t) => {
  for (const env of [
    { ADMIN_PASSWORD: undefined },
    { ADMIN_PASSWORD: "48291" },
    { ADMIN_PASSWORD: "4829154829154" },
    { ADMIN_PASSWORD: "48291a" },
    { ADMIN_PASSWORD: "482915\n" },
    { POSTHOG_KEY: undefined },
    { POSTHOG_PROJECT_ID: "1/../2" },
  ]) {
    await t.test(Object.keys(env)[0] + " " + Object.values(env)[0], async (t) => {
      const calls = setup(t, { env });
      const response = await open(env.ADMIN_PASSWORD ?? "");
      assert.equal(response.status, 503);
      assert.equal(calls.length, 0);
    });
  }
});
test("asks for a password and reveals nothing without the right one", async (t) => {
  const calls = setup(t);
  for (const secret of [null, "", "wrong", password + "x", password.slice(0, -1)]) {
    const response = await open(secret);
    assert.equal(response.status, 401);
    assert.match(response.headers.get("www-authenticate"), /^Basic /);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.doesNotMatch(await response.text(), /Visitors|phx_/);
  }
  for (const authorization of ["Bearer " + password, "Basic", "Basic %%%"]) {
    const request = new Request("https://x.test/admin", { headers: { authorization } });
    assert.equal((await GET(request)).status, 401);
  }
  assert.equal(calls.length, 0);
});
test("shows the results and keeps secrets on the server", async (t) => {
  const calls = setup(t);
  const response = await open();
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.match(response.headers.get("x-robots-tag"), /noindex/);
  for (const text of [
    "<dt>Visitors</dt><dd>4</dd>",
    "<dt>Résumé opens</dt><dd>3</dd>",
    "<dt>Contact clicks</dt><dd>2</dd>",
    "<dt>Average active time</dt><dd>2m 10s</dd>",
    "<dt>Average scroll</dt><dd>62%</dd>",
    "Pune, India",
    "Lightning OCR",
    "AuthentiTrace Vision",
    "acme",
    "opened résumé",
  ])
    assert(html.includes(text), text);
  assert(!html.includes(password) && !html.includes("phx_test_key"));
  assert.doesNotMatch(html, /<script|style=/);
  assert.equal(calls.length, 2);
  for (const { url, options } of calls) {
    assert.equal(url, "https://eu.posthog.com/api/projects/123/query/");
    assert.equal(options.headers.Authorization, "Bearer phx_test_key");
  }
});
test("accepts a 12-digit password", async (t) => {
  setup(t, { env: { ADMIN_PASSWORD: "482915482915" } });
  assert.equal((await open("482915482915")).status, 200);
  assert.equal((await open("482915")).status, 401);
});
test("escapes values that strangers can send", async (t) => {
  const attack = '"><img src=x onerror=alert(1)>';
  const kinds = ["source", "company", "place", "section", "link", "demo", "device"];
  setup(t, {
    reply: (name) =>
      Response.json({
        results:
          name === "admin visits"
            ? [[1798020000, attack, attack, attack, attack, 5, 0, [attack]]]
            : kinds.map((kind) => [kind, attack, 1]),
      }),
  });
  const response = await open();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert(html.includes("&lt;img"));
  assert(!html.includes("<img"));
});
test("allows only the two periods", async (t) => {
  const calls = setup(t);
  await open(password, "/admin?days=30");
  assert(calls.every(({ sql }) => /interval 30 day/.test(sql)));
  calls.length = 0;
  await open(password, "/admin?days=9999%20day%20or%201");
  assert(calls.every(({ sql }) => /interval 7 day/.test(sql) && !sql.includes("9999")));
});
test("ignores test visits from before launch", async (t) => {
  const calls = setup(t);
  await open();
  for (const { sql } of calls) {
    const reads = sql.split("from events").length - 1;
    assert.equal(sql.split("toUnixTimestamp(timestamp) >= 1798046100").length - 1, reads);
  }
});
test("explains an empty period", async (t) => {
  setup(t, {
    reply: (name) =>
      Response.json({ results: name === "admin visits" ? [] : [["total", "scroll", null]] }),
  });
  const response = await open();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /No visits in this period/);
  assert.doesNotMatch(html, /NaN|undefined|null/);
});
test("hides PostHog's response when a query fails", async (t) => {
  const failures = {
    "rate limit": () => new Response("secret detail", { status: 429 }),
    "not JSON": () => new Response("secret detail"),
    "no results": () => Response.json({ detail: "secret detail" }),
    "network error": () => {
      throw new Error("secret detail");
    },
  };
  for (const [name, reply] of Object.entries(failures)) {
    await t.test(name, async (t) => {
      setup(t, { reply });
      const response = await open();
      assert.equal(response.status, 502);
      assert.doesNotMatch(await response.text(), /secret detail/);
    });
  }
});
test("maps /admin without linking to it", () => {
  const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url)));
  assert.deepEqual(config.rewrites, [{ source: "/admin", destination: "/api/admin" }]);
  assert(!readFileSync(new URL("../index.html", import.meta.url), "utf8").includes("/admin"));
});
