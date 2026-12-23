const { chromium } = require("playwright");
const { DatabaseSync } = require("node:sqlite");
const assert = require("node:assert/strict");
const { once } = require("node:events");
async function check() {
  const { createApp } = await import("../server.mjs");
  const db = new DatabaseSync(":memory:");
  const server = createApp(db).listen(0, "127.0.0.1");
  await once(server, "listening");
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const origin = "http://127.0.0.1:" + server.address().port;
    // Serve the unmodified static page without the local inbox.
    await page.route(origin + "/", (route) => route.fulfill({
      path: "index.html", contentType: "text/html",
    }), { times: 1 });
    await page.goto(origin);
    assert.equal(await page.locator("#contact-form").isVisible(), false);
    assert.equal(await page.locator(".talk").getAttribute("href"), "mailto:jaswanthsrisai096@gmail.com");
    console.log("Static email fallback PASS");
    await page.reload();
    await page.getByRole("slider").press("ArrowRight");
    assert.equal(await page.locator(".scan").evaluate((el) => el.style.width), "51%");
    await page.locator(".talk").click();
    assert.equal(new URL(page.url()).hash, "#contact");
    await page.getByLabel("Your name").fill("Sam");
    await page.getByLabel("Email address").fill("sam@example.org");
    const field = page.getByLabel("Message", { exact: true });
    await field.fill("Can we talk about Komute?");
    await page.route("**/api/contact", (route) => route.fulfill({ status: 503 }), { times: 1 });
    await page.getByRole("button", { name: "Send message" }).click();
    await page.getByText(/couldn.t save/i).waitFor();
    assert.equal(await field.inputValue(), "Can we talk about Komute?");
    await page.getByRole("button", { name: "Send message" }).click();
    await page.getByText(/message received/i).waitFor();
    assert.equal(db.prepare("select email from messages").get().email, "sam@example.org");
    assert.equal(await field.inputValue(), "");
    console.log("Contact recovery and submission PASS");
  } finally {
    await browser.close();
    server.close();
    db.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
