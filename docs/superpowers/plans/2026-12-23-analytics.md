# Portfolio Analytics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Jaswanth's rules forbid subagents. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show Jaswanth how visitors use the portfolio, with no cookies, no banner and no typed text leaving the browser.

**Architecture:** `app.js` decides whether to track, then imports `analytics.mjs` after page load. That module gets country and city from `/api/geo`, starts a self-hosted PostHog library, and sends a fixed set of named events.

**Tech Stack:** Plain JavaScript modules, Node 24+, Vercel Functions, `posthog-js` 1.467.9, Playwright 1.66 for browser checks.

**Spec:** [2026-12-23-analytics-design.md](../specs/2026-12-23-analytics-design.md)

## Global Constraints

- No npm dependency, build step, cookie or browser storage. The one exception is the owner's `folio-notrack` localStorage flag.
- Track only when `location.hostname === "jaswanth.dpdns.org"`.
- The only new network host is `https://eu.i.posthog.com`. `script-src` and `frame-ancestors` do not change.
- Never send a link address, element text or field value in a custom event.
- Footer text, exactly: `Visit analytics by PostHog, including approximate location. No cookies, and nothing you type is recorded.`
- Idle cutoff: 60 seconds. Location timeout: 1.5 seconds.
- Do not commit, push or deploy until Jaswanth asks. Work stays on `feat/static-folio`.

## Review Focus

1. **Middle-click on the résumé:** opens a new tab without a `click` event. It must still count. (Task 3)
2. **Back button after the résumé:** the browser may restore the old page. Events must not double. (Task 3)
3. **Location lookup fails or hangs:** events still arrive, without location. (Task 2)
4. **City names such as `S%C3%A3o%20Paulo`, or broken encoding:** decode the first, omit the second. (Task 1)
5. **Browser storage disabled:** the page works, and `?notrack` still blocks that visit. (Task 2)

## Files

| File | Responsibility |
|---|---|
| `api/geo.mjs` (new) | Country and city from Vercel headers |
| `analytics.mjs` (new) | PostHog setup, labels, demo events, section timer |
| `assets/analytics/posthog.mjs`, `posthog-license.txt` (new) | Pinned library and licence |
| `app.js`, `index.html` | Tracking gate and footer line |
| `server.mjs`, `vercel.json` | Security policy and public file list |
| `tests/geo.test.mjs`, `tests/analytics.cjs` (new), `tests/server.test.mjs` | Checks |
| `package.json`, `README.md` | Test commands and usage notes |
| `docs/resume.html`, `assets/resume.pdf` | Tagged portfolio link |

---

### Task 1: Location function

**Files:** Create `api/geo.mjs`, `tests/geo.test.mjs`. Modify `package.json`.

**Interfaces:** Produces `GET(request: Request): Response`. The JSON body is `{ country?: string, city?: string }`.

- [ ] **Step 1: Write the failing tests** in `tests/geo.test.mjs`

```js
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
```

- [ ] **Step 2:** Set the `test` script to `node --test tests/server.test.mjs tests/geo.test.mjs`. Run `npm test`. Expect FAIL: `api/geo.mjs` not found.
- [ ] **Step 3:** Implement `GET` in `api/geo.mjs`. Read only the two Vercel headers. Return `Response.json(...)` with `Cache-Control: no-store`.
- [ ] **Step 4:** Run `npm test`. Expect PASS.

---

### Task 2: Private tracking foundation

**Files:** Create `analytics.mjs`, `assets/analytics/posthog.mjs`, `assets/analytics/posthog-license.txt`, `tests/analytics.cjs`. Modify `app.js`, `index.html`, `server.mjs`, `vercel.json`, `tests/server.test.mjs`, `package.json`.

**Interfaces:**
- Consumes: `/api/geo` from Task 1.
- Produces: `start(): Promise<void>` in `analytics.mjs`. Importing the module has no side effects.
- Produces for tests: `open({ path = "/", geo, blockPosthog, init })` returns `{ page, events, requests, errors }`. `events` holds decoded PostHog events.

- [ ] **Step 1: Vendor the library.** Run `npm pack posthog-js@1.467.9 --ignore-scripts` in an empty scratch folder. Copy `package/dist/module.no-external.js` to `assets/analytics/posthog.mjs`. Copy `package/LICENSE` to `assets/analytics/posthog-license.txt`. Do not edit either file.

- [ ] **Step 2: Write the failing server tests** in `tests/server.test.mjs`

```js
test("both hosts send the same security policy", async (t) => {
  const { url } = await fixture(t);
  const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url)));
  const policy = config.headers[0].headers.find((h) => h.key === "Content-Security-Policy").value;
  assert.equal((await fetch(url)).headers.get("content-security-policy"), policy);
  assert.match(policy, /connect-src 'self' https:\/\/eu\.i\.posthog\.com;/);
  assert.match(policy, /script-src 'self' 'wasm-unsafe-eval';/);
});
test("serves the analytics files", async (t) => {
  const { url } = await fixture(t);
  for (const file of ["/analytics.mjs", "/assets/analytics/posthog.mjs", "/assets/analytics/posthog-license.txt"])
    assert.equal((await fetch(url + file)).status, 200);
});
```

- [ ] **Step 3: Build the browser test helper** in `tests/analytics.cjs`. Follow the launch and cleanup pattern in `tests/contact.cjs`.
  - Route `https://jaswanth.dpdns.org/**` to the local `createApp` server and keep its response headers. This exercises the real hostname gate and security policy.
  - Fulfil `/api/geo` with `geo`, by default `{ country: "IN", city: "Pune" }`.
  - Record and fulfil `https://*.posthog.com/**`. No test may reach the real PostHog.
  - Use a normal desktop Chrome user agent and make `navigator.webdriver` false. PostHog drops headless browsers, which would make every privacy check pass on no data.
  - Decode bodies as JSON first, then as base64 JSON. Fetch sends the first form and `sendBeacon` sends the second.
  - Flatten `batch` arrays into `events`. Collect page errors and security policy messages in `errors`.

- [ ] **Step 4: Write the failing browser tests**

| Test | Assertions |
|---|---|
| sends a page view with location and campaign | Open `/?utm_source=job_application&utm_campaign=acme`. One `$pageview` has `country: "IN"`, `city: "Pune"`, `utm_campaign: "acme"` and `$cookieless_mode: true`. |
| stores nothing and contacts one host | `document.cookie` is empty, localStorage is empty, sessionStorage holds only `folio-viewed`. Every PostHog request goes to `eu.i.posthog.com`. `errors` is empty. |
| sends heatmap coordinates | Click the page and wait 6 seconds. One `$$heatmap` event has a `click` point. |
| survives a failed or slow location lookup | With `/api/geo` returning 500, and again with it never answering, `$pageview` arrives without `country` or `city`. |
| owner opt-out persists | Open `/?notrack`, then `/`. Neither visit makes a PostHog request. |
| opt-out works without storage | Make `localStorage` throw. `/?notrack` makes no PostHog request and no page error. |
| other hosts stay silent | Open the local server address. No request for `analytics.mjs` or PostHog. |
| page works when PostHog is blocked | Abort PostHog requests. `errors` has no page error, and the `#scenario` control still updates `#decision`. |

- [ ] **Step 5:** Set `test:browser` to also run `node tests/analytics.cjs`. Run `npm test` and `node tests/analytics.cjs`. Expect both to FAIL.

- [ ] **Step 6: Update the policy and file list.** In `vercel.json` and `server.mjs`, add `connect-src 'self' https://eu.i.posthog.com;` after `script-src`. Add the three new public files to `files` in `server.mjs`.

- [ ] **Step 7: Add the gate** at the end of `app.js`. A `notrack` query parameter sets `folio-notrack` in localStorage and blocks that visit even if storage throws. Otherwise, on the production host with no flag, import `./analytics.mjs` after the window `load` event and call `start()`. Swallow a failed import, because analytics must never affect the page.

- [ ] **Step 8: Implement `start()`** in `analytics.mjs`. Fetch `/api/geo` with `AbortSignal.timeout(1500)`, falling back to `{}`. Import the library inside `start()`, then call `init` with these tested options:

```js
{
  api_host: "https://eu.i.posthog.com",
  defaults: "2026-08-30",
  cookieless_mode: "always",
  person_profiles: "never",
  autocapture: false, // Link addresses and demo text can contain what a visitor typed.
  rageclick: false,
  capture_heatmaps: true,
  capture_pageview: true,
  capture_pageleave: true,
  capture_dead_clicks: false,
  capture_performance: false,
  capture_exceptions: false,
  disable_session_recording: true,
  disable_surveys: true,
  advanced_disable_flags: true,
  disable_compression: true, // Keeps payloads readable in the network tab and tests.
  before_send, // Adds country and city to each event.
}
```

Keep the token in `const TOKEN`. Use `phc_test` until Jaswanth sends the real public token.

- [ ] **Step 9:** Add the exact footer text in a `<small>` directly above `.end` in `index.html`.
- [ ] **Step 10:** Run `npm test` and `npm run test:browser`. Expect PASS, including no sideways scroll at 320 px.

---

### Task 3: Link and demo events

**Files:** Modify `analytics.mjs`, `tests/analytics.cjs`.

**Interfaces:**
- Consumes: `start()` and the `open()` helper from Task 2.
- Produces: `sectionOf(element: Element | null): string | null`. It returns the `id` of the closest `article[id]`, `section` or `footer`, `"hero"` for the section without an id, or `null`.
- Produces: `linkLabel(link: HTMLAnchorElement): string | null`.

`linkLabel` uses the first matching rule:

| Link | Label |
|---|---|
| Same-page `#` link | `null`, send nothing |
| `id="draft"` | `email_draft` |
| `mailto:` | `email` |
| Path ends in `/resume.pdf` | `resume` |
| Own host, path starts with `/evidence/` | `evidence` |
| `github.com` | `github` |
| `www.linkedin.com` | `linkedin` |
| `www.codechef.com` | `codechef` |
| `vaani-tutor.vercel.app` or `komute.org` | `live_app` |
| Anything else | `other` |

- [ ] **Step 1: Write the failing tests**

| Test | Assertions |
|---|---|
| labels links by section | Clicking the Komute Local link sends `{ label: "github", section: "komute" }`. The hero résumé sends `{ label: "resume", section: "hero" }`, and the event arrives although the page navigates away. |
| counts a middle-click once | Middle-click the résumé. Exactly one `resume` event. |
| does not double after Back | Click the résumé, go back, then click it again. Exactly two `resume` events in total. |
| ignores same-page links | Clicking `Explore work` sends no `link_clicked`. |
| counts each demo once per load | Use each demo twice. Exactly one `demo_used` each for `komute`, `mask`, `ocr` and `face`. |
| never sends typed text | See below. |

```js
// Type the marker everywhere, then click every place that repeats it.
const marker = "ZQSENTINEL";
await page.locator("#example").fill(marker);
await page.locator("#agent .mask").click();
await page.getByLabel("Your name").fill(marker);
await page.getByLabel("Email address").fill(marker + "@example.org");
await page.getByLabel("Message", { exact: true }).fill(marker);
await page.getByRole("button", { name: "Prepare email" }).click();
await page.locator("#draft").click();
// Leave the page, then wait for the queued events.
assert(events.some((e) => e.event === "link_clicked" && e.properties.label === "email_draft"));
assert(events.some((e) => e.event === "demo_used" && e.properties.demo === "mask"));
assert(events.some((e) => e.event === "$$heatmap"));
assert(!JSON.stringify(events).toLowerCase().includes(marker.toLowerCase()));
```

For this test, serve the unmodified `index.html`, as `tests/contact.cjs` does, and keep the security policy header. The local server otherwise swaps the draft form for the inbox form.

- [ ] **Step 2:** Run `node tests/analytics.cjs`. Expect FAIL: no `link_clicked` event.
- [ ] **Step 3:** Implement both functions and one delegated document listener each for `click` and `auxclick` (button 1 only). Capture `link_clicked` with `{ label, section }` and options `{ transport: "sendBeacon", send_instantly: true }`.
- [ ] **Step 4:** Send `demo_used` with `{ demo }` on: `#scenario` change (`komute`), `#example` input or the redaction checkbox change (`mask`), `.snapshot` change (`ocr`), and `#run-face` click (`face`).
- [ ] **Step 5:** Run `node tests/analytics.cjs`. Expect PASS.

---

### Task 4: Active time per section

**Files:** Modify `analytics.mjs`, `tests/analytics.cjs`.

**Interfaces:** Consumes `sectionOf()` from Task 3. Produces the `section_time` event with `{ section: string, seconds: number }`.

- [ ] **Step 1: Write the failing tests.** Drive time with Playwright's `page.clock`. Simulate hiding by overriding `document.visibilityState` and dispatching `visibilitychange`. Allow one second of tolerance.

| Test | Assertions |
|---|---|
| times the project on screen | Centre `#ocr`, run 10 seconds, hide. `ocr` has about 10 seconds. `work` has none for that period. |
| stops when idle | Centre `#komute`, run 120 seconds with no input, hide. `komute` has about 60 seconds. |
| stops when hidden | Hide, run 30 seconds, show, run 5 seconds, hide. The second send has about 5 seconds. |
| never sends time twice | Hide twice, then leave the page. The total equals the visible time. |

- [ ] **Step 2:** Run `node tests/analytics.cjs`. Expect FAIL: no `section_time` event.
- [ ] **Step 3: Implement the timer.** Each second, if the tab is visible and the last input is under 60 seconds old, add one to `sectionOf(document.elementFromPoint(innerWidth / 2, innerHeight / 2))`. Input means `pointerdown`, `pointermove`, `keydown`, `wheel`, `scroll` or `touchstart`, with passive listeners. Page load counts as input. On `visibilitychange` to hidden and on `pagehide`, send one event per section by beacon, then clear the totals.
- [ ] **Step 4:** Run `npm run test:browser`. Expect PASS.

---

### Task 5: Résumé link and notes

**Files:** Modify `docs/resume.html`, `assets/resume.pdf`, `README.md`.

A scratch print on 2026-12-23 confirmed that `docs/resume.html` produces the published PDF: same text, two pages.

- [ ] **Step 1:** Save the text of the current PDF with `pdftotext -layout`. In the header of `docs/resume.html`, change only the link address to `https://jaswanth.dpdns.org/?utm_source=resume`.
- [ ] **Step 2:** Print it to a scratch PDF with headless Chrome and `--no-pdf-header-footer`.
- [ ] **Step 3:** Compare. The text must match the saved copy, `pdfinfo` must show two pages, and the new link must be present. Then replace `assets/resume.pdf`.
- [ ] **Step 4:** Add an "Analytics" section to `README.md`: what is recorded, the `?notrack` link, the campaign link format, and how to update the pinned library.
- [ ] **Step 5:** Run `npm test` and `npm run test:browser`. Expect PASS.

---

### Task 6: Review and release

- [ ] **Step 1:** Run `ponytail:ponytail-review`, then `securitymaxxing:diff`. Fix every finding and rerun all tests.
- [ ] **Step 2:** Get the public EU project token from Jaswanth and replace `phc_test`. Confirm that `grep -n phc_test analytics.mjs` finds nothing. Confirm that he turned on **Enable cookieless tracking**.
- [ ] **Step 3:** Ask Jaswanth before committing, pushing or deploying.
- [ ] **Step 4:** On the Vercel preview, confirm that `/api/geo` returns only country and city, and that the home page, résumé and face demo still load. This is the project's first Vercel Function, so the local server cannot prove this step.
- [ ] **Step 5:** After production deployment, open the site once in a normal browser. Confirm that the visit reaches PostHog with a country, a section time and a link click. Then open `/?notrack`.
- [ ] **Step 6:** Set the three admin variables in Vercel and open `/admin`. Confirm that the password works, a wrong password fails, and the real PostHog queries return data. For the heatmap in PostHog, use a URL wildcard so that company links share one map.

## Not verified yet

- PostHog's servers accepting these events. The scratch trial used faked responses.
- The heatmap screenshot view on the free plan.
- `/api/geo` on Vercel.
