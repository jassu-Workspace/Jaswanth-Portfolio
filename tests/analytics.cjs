const { chromium } = require("playwright");
const { DatabaseSync } = require("node:sqlite");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { execFileSync } = require("node:child_process");
const { createServer } = require("node:https");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const fs = require("node:fs");

const live = "https://jaswanth.dpdns.org";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(check, what) {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await sleep(100);
  }
  assert.fail("Timed out waiting for " + what);
}
// PostHog sends JSON with fetch and base64 JSON with sendBeacon.
function decode(body) {
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    data = JSON.parse(Buffer.from(body, "base64").toString("utf8"));
  }
  return data.batch ?? [data].flat();
}

async function run() {
  const { createApp } = await import("../server.mjs");
  const db = new DatabaseSync(":memory:");
  const server = createApp(db).listen(0, "127.0.0.1");
  await once(server, "listening");
  const local = "http://127.0.0.1:" + server.address().port;
  // Playwright cannot intercept requests sent while a page closes. Resolve PostHog to this
  // receiver inside the browser, so exit events are checked and none reach the real project.
  const dir = fs.mkdtempSync(join(tmpdir(), "folio-"));
  const key = join(dir, "key.pem");
  const cert = join(dir, "cert.pem");
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-days",
      "1",
      "-subj",
      "/CN=localhost",
    ].concat(["-keyout", key, "-out", cert]),
    { stdio: "ignore" },
  );
  let events = [];
  const receiver = createServer(
    { key: fs.readFileSync(key), cert: fs.readFileSync(cert) },
    async (req, res) => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      if (req.method === "POST") events.push(...decode(Buffer.concat(chunks).toString()));
      res.writeHead(200, {
        "Access-Control-Allow-Origin": req.headers.origin ?? "*",
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Headers": "content-type",
      });
      res.end("{}");
    },
  ).listen(0, "127.0.0.1");
  await once(receiver, "listening");
  fs.rmSync(dir, { recursive: true });
  // PostHog drops headless browsers, which would let privacy checks pass on no data.
  // A per-context user agent is lost while a page closes, so set it for the whole browser.
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: [
      "--user-agent=Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
      "--host-resolver-rules=MAP *.posthog.com 127.0.0.1:" + receiver.address().port,
      "--ignore-certificate-errors",
      "--disable-features=LocalNetworkAccessChecks", // Lets the live address reach the receiver.
    ],
  });
  const contexts = [];

  // Serve the local site at the live address. No request reaches the real site.
  async function open({
    path = "/",
    origin = live,
    geo = { country: "IN", city: "Pune" },
    blockPosthog = false,
    staticPage = false,
    clock = false,
    init,
  } = {}) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    contexts.push(context);
    await context.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }),
    );
    if (init) await context.addInitScript(init);
    events = [];
    const received = events;
    const requests = [];
    const errors = [];
    context.on("request", (request) => requests.push(request.url()));
    await context.route(live + "/**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/geo") {
        if (geo === "hang") return;
        if (geo === "fail") return route.fulfill({ status: 500 });
        return route.fulfill({ json: geo });
      }
      if (url.pathname === "/assets/resume.pdf")
        return route.fulfill({ contentType: "text/html", body: "Résumé" });
      const response = await route.fetch({ url: local + url.pathname + url.search });
      // Vercel serves the unmodified page. The Node server adds its inbox.
      if (staticPage && url.pathname === "/")
        return route.fulfill({ response, body: fs.readFileSync("index.html", "utf8") });
      return route.fulfill({ response });
    });
    if (blockPosthog) await context.route("https://*.posthog.com/**", (route) => route.abort());
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (/Content Security Policy/.test(message.text())) errors.push(message.text());
    });
    if (clock) await page.clock.install();
    await page.goto(origin + path);
    const named = (name) => received.filter((e) => e.event === name);
    const ready = () => until(() => named("$pageview").length, "the page view");
    return { page, events: received, named, requests, errors, ready };
  }
  const posthog = (requests) => requests.filter((url) => new URL(url).host.endsWith("posthog.com"));
  const setVisible = (page, state) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "visibilityState", { value, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, state);
  const centre = (page, selector) =>
    page.locator(selector).evaluate((node) => node.scrollIntoView({ block: "center" }));
  const seconds = (events, section) =>
    events
      .filter((e) => e.event === "section_time" && (!section || e.properties.section === section))
      .reduce((sum, e) => sum + e.properties.seconds, 0);
  const near = (actual, expected) =>
    assert(Math.abs(actual - expected) <= 2, actual + " is not about " + expected);
  // Start timing from a clean point after the library loads.
  async function timed(selector) {
    const view = await open({ clock: true });
    await view.ready();
    await setVisible(view.page, "hidden");
    await sleep(300);
    view.events.length = 0;
    await setVisible(view.page, "visible");
    await centre(view.page, selector);
    return view;
  }

  const tests = {
    async "sends a page view with location and campaign"() {
      const { named, ready } = await open({
        path: "/?utm_source=job_application&utm_campaign=acme",
      });
      await ready();
      assert.equal(named("$pageview").length, 1);
      const { properties } = named("$pageview")[0];
      assert.equal(properties.country, "IN");
      assert.equal(properties.city, "Pune");
      assert.equal(properties.utm_source, "job_application");
      assert.equal(properties.utm_campaign, "acme");
      assert.equal(properties.$cookieless_mode, true);
    },
    async "stores nothing and contacts one host"() {
      const { page, requests, errors, ready } = await open();
      await ready();
      assert.deepEqual(
        await page.evaluate(() => [
          document.cookie,
          Object.keys(localStorage),
          Object.keys(sessionStorage),
        ]),
        ["", [], ["folio-viewed"]],
      );
      assert.deepEqual(
        [...new Set(posthog(requests).map((url) => new URL(url).host))],
        ["eu.i.posthog.com"],
      );
      assert.deepEqual(errors, []);
    },
    async "sends heatmap coordinates"() {
      const { page, named, ready } = await open();
      await ready();
      await page.mouse.click(640, 400);
      await until(() => named("$$heatmap").length, "the heatmap");
      const points = named("$$heatmap").flatMap((e) =>
        Object.values(e.properties.$heatmap_data).flat(),
      );
      assert(points.some((point) => point.type === "click"));
    },
    async "survives a failed or slow location lookup"() {
      for (const geo of ["fail", "hang"]) {
        const { named, ready, errors } = await open({ geo });
        await ready();
        const { properties } = named("$pageview")[0];
        assert(!("country" in properties) && !("city" in properties), geo);
        assert.deepEqual(errors, []);
      }
    },
    async "owner opt-out persists"() {
      const { page, requests } = await open({ path: "/?notrack" });
      await sleep(1500);
      await page.goto(live + "/");
      await sleep(1500);
      assert(!requests.some((url) => url.endsWith("/analytics.mjs")));
      assert.deepEqual(posthog(requests), []);
    },
    async "opt-out works without storage"() {
      const init = () =>
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new Error("Storage is disabled");
          },
        });
      const { requests, errors } = await open({ path: "/?notrack", init });
      await sleep(1500);
      assert(!requests.some((url) => url.endsWith("/analytics.mjs")));
      assert.deepEqual(errors, []);
    },
    async "other hosts stay silent"() {
      const { requests } = await open({ origin: local });
      await sleep(1500);
      assert(!requests.some((url) => url.endsWith("/analytics.mjs")));
      assert.deepEqual(posthog(requests), []);
    },
    async "page works when PostHog is blocked"() {
      const { page, requests, errors } = await open({ blockPosthog: true });
      await until(() => posthog(requests).length, "a blocked request");
      await page.locator("#scenario").selectOption("retry");
      assert.match(await page.locator("#decision").textContent(), /barcode/);
      assert.deepEqual(errors, []);
    },
    async "labels links by section"() {
      const { page, named, ready } = await open();
      await ready();
      // Record the click without loading GitHub.
      await page.context().route("https://github.com/**", (route) => route.fulfill({ body: "" }));
      await page.locator('#komute a[href$="/Komute-Local"]').click();
      await until(() => named("link_clicked").length === 1, "the GitHub click");
      const seen = named("$pageview").length;
      await page.goto(live + "/");
      await until(() => named("$pageview").length > seen, "the second page view");
      await page.locator(".hero .resume").click();
      await until(() => named("link_clicked").length === 2, "the résumé click");
      assert.deepEqual(
        named("link_clicked").map(({ properties: { label, section } }) => ({ label, section })),
        [
          { label: "github", section: "komute" },
          { label: "resume", section: "hero" },
        ],
      );
    },
    async "counts a middle-click once"() {
      const { page, named, ready } = await open();
      await ready();
      await page.locator(".hero .resume").click({ button: "middle" });
      await sleep(1500);
      assert.deepEqual(
        named("link_clicked").map((e) => e.properties.label),
        ["resume"],
      );
    },
    async "does not double after Back"() {
      const { page, named, ready } = await open();
      await ready();
      const resume = page.locator(".hero .resume");
      await resume.click();
      await page.waitForURL("**/resume.pdf");
      const seen = named("$pageview").length;
      await page.goBack();
      await until(() => named("$pageview").length > seen, "the second page view");
      await resume.click();
      await sleep(1500);
      assert.equal(named("link_clicked").length, 2);
    },
    async "ignores same-page links"() {
      const { page, named, ready } = await open();
      await ready();
      await page.getByRole("link", { name: "Explore work" }).click();
      await page.locator("#scenario").selectOption("retry");
      await until(() => named("demo_used").length, "a later event");
      assert.deepEqual(named("link_clicked"), []);
    },
    async "counts each demo once per load"() {
      const { page, named, ready } = await open();
      await ready();
      for (const value of ["retry", "pass"]) await page.locator("#scenario").selectOption(value);
      for (const value of ["one", "two"]) await page.locator("#example").fill(value);
      const models = page.locator(".snapshot label");
      for (const i of [0, 1, 2]) await models.nth(i).click();
      await page.locator("#run-face").click();
      await page.locator("#face-result").waitFor({ state: "visible" });
      await page.locator("#run-face").click();
      await until(() => named("demo_used").length >= 4, "four demos");
      await sleep(3500);
      assert.deepEqual(
        named("demo_used")
          .map((e) => e.properties.demo)
          .sort(),
        ["face", "komute", "mask", "ocr"],
      );
    },
    async "never sends typed text"() {
      const { page, events, named, ready } = await open({ staticPage: true });
      await ready();
      const marker = "ZQSENTINEL";
      await page.locator("#example").fill(marker);
      await page.locator("#agent .mask").click();
      await page.getByLabel("Your name").fill(marker);
      await page.getByLabel("Email address").fill(marker + "@example.org");
      await page.getByLabel("Message", { exact: true }).fill(marker);
      await page.getByRole("button", { name: "Prepare email" }).click();
      assert((await page.locator("#draft").getAttribute("href")).includes(marker));
      await page.locator("#draft").click();
      await until(() => named("$$heatmap").length, "the heatmap");
      await page.goto("about:blank");
      await until(() => named("$pageleave").length, "the page leave");
      // These prove the capture was live before checking that the text is absent.
      assert(named("link_clicked").some((e) => e.properties.label === "email_draft"));
      assert(named("demo_used").some((e) => e.properties.demo === "mask"));
      assert(!JSON.stringify(events).toLowerCase().includes(marker.toLowerCase()));
    },
    async "times the project on screen"() {
      const { page, events } = await timed("#ocr");
      await page.clock.runFor(10000);
      await setVisible(page, "hidden");
      await until(() => seconds(events), "section time");
      near(seconds(events, "ocr"), 10);
      assert.equal(seconds(events, "work"), 0);
    },
    async "stops when idle"() {
      const { page, events } = await timed("#komute");
      await page.clock.runFor(120000);
      await setVisible(page, "hidden");
      await until(() => seconds(events), "section time");
      near(seconds(events, "komute"), 60);
    },
    async "stops when hidden"() {
      const { page, events } = await timed("#ocr");
      await setVisible(page, "hidden");
      await sleep(300);
      events.length = 0;
      await page.clock.runFor(30000);
      await setVisible(page, "visible");
      await page.clock.runFor(5000);
      await setVisible(page, "hidden");
      await until(() => seconds(events), "section time");
      near(seconds(events), 5);
    },
    async "sends time and scroll depth when a link leaves the page"() {
      const { page, events, named } = await timed("#ocr");
      await page.clock.runFor(10000);
      await page.locator("footer .resume").evaluate((link) => {
        link.href = "assets/resume.pdf";
        link.click();
      });
      await until(() => named("$pageleave").length, "the page leave");
      await until(() => seconds(events, "ocr"), "section time");
      near(seconds(events, "ocr"), 10);
      assert(named("$pageleave")[0].properties.$prev_pageview_max_scroll_percentage > 0.2);
    },
    async "never sends time twice"() {
      const { page, events } = await timed("#ocr");
      await page.clock.runFor(10000);
      await setVisible(page, "hidden");
      await setVisible(page, "hidden");
      await page.goto("about:blank");
      await until(() => seconds(events), "section time");
      await sleep(500);
      near(seconds(events), 10);
    },
  };

  let failed = 0;
  try {
    for (const [name, test] of Object.entries(tests)) {
      try {
        await test();
        console.log("PASS", name);
      } catch (error) {
        failed++;
        console.log("FAIL", name + ":", error.message.split("\n").slice(0, 6).join(" "));
      }
      for (const context of contexts.splice(0)) await context.close();
    }
  } finally {
    await browser.close();
    receiver.close();
    server.close();
    db.close();
  }
  assert.equal(failed, 0, failed + " analytics checks failed");
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
