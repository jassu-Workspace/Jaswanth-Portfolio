const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { firefox } = require("playwright");

async function check() {
  const browser = await firefox.launch();
  try {
    const url = process.argv[2] || pathToFileURL("index.html").href;
    for (const width of [390, 1280]) {
      const page = await browser.newPage({
        viewport: { width, height: 840 },
        reducedMotion: "no-preference",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(url);
      await page.reload();
      const opening = page.locator(".opening");
      assert(await opening.isVisible(), "Refresh should replay the intro");
      await opening.waitFor({ state: "hidden", timeout: 2500 });
      for (const selector of ["#komute .visual", ".research-stats", ".capabilities > div"]) {
        const target = page.locator(selector).first();
        await target.evaluate((el) =>
          scrollBy({ top: el.getBoundingClientRect().top - innerHeight * 0.85, behavior: "instant" }),
        );
        await page.waitForFunction(
          (selector) => document.querySelector(selector).getAnimations().some((a) => a.playState === "running"),
          selector,
          { timeout: 1500 },
        );
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      assert.equal(await opening.isVisible(), false);
      const panel = page.locator(".research-stats").first();
      await panel.scrollIntoViewIfNeeded();
      assert.equal(await panel.evaluate((el) => getComputedStyle(el).animationName), "none");
      assert.deepEqual(errors, []);
      await page.close();
      console.log("Firefox", browser.version(), width, "intro, reveals and reduced motion PASS");
    }
  } finally {
    await browser.close();
  }
}
check().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
