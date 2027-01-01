const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");
async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [320, 390, 768, 1440]) {
      const page = await browser.newPage({
        viewport: { width, height: 840 },
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("requestfailed", (r) => errors.push(r.url()));
      await page.goto(pathToFileURL("index.html").href);
      const links = await page.locator("a").evaluateAll((nodes) => nodes.map((a) => a.href));
      assert.deepEqual(
        links.filter((url) => url.startsWith("mailto:")),
        Array(2).fill("mailto:jaswanthsrisai096@gmail.com"),
      );
      assert(
        links.includes("https://www.linkedin.com/in/jaswanth-sri-sai-venkat-dangeti-40ab35243/"),
      );
      assert(links.includes("https://www.codechef.com/users/jaswanth_1004"));
      for (const slug of [
        "171-code",
        "skimmer",
        "Komute-Local",
        "LightOCR-WeightSpace",
        "bolo-tutor",
        "RAG-QB-answerer",
        "Insta-Automation",
        "File-explorer-Rust",
        "AuthentiTrace",
        "authentitrace-image-forensics",
      ])
        assert(links.includes("https://github.com/jassu-Workspace/" + slug), slug);
      for (const key of ["research", "skills", "opensource", "reading", "credentials"])
        assert(await page.locator("#" + key).isVisible(), key);
      const research = page.locator("#research");
      assert.equal(await research.locator("article").count(), 2);
      assert.match(await research.innerText(), /WAMS 2027/i);
      assert.match(await research.innerText(), /4\.5%[^]*seed 0/i);
      const researchDetail = research.locator("details").first();
      await researchDetail.locator("summary").focus();
      await page.keyboard.press("Enter");
      assert(await researchDetail.evaluate((el) => el.open));
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("nav a[href='#research']").count(), 1);
      assert.equal(await page.locator("#opensource a[data-merged]").count(), 4);
      assert.equal(await page.locator("#credentials a[href*='academy.claude.com']").count(), 4);
      assert(
        links.includes(
          "https://oaiacademy.credential.net/417344cb-3d87-468a-aa6c-0178622de006#acc.osTm548r",
        ),
      );
      assert.equal(await page.locator("#reading a.paper").count(), 3);
      assert(!(await page.locator("main").innerText()).includes("380 ms"));
      if (width <= 950) {
        const summary = page.locator(".menu summary");
        await summary.click();
        await page.keyboard.press("Escape");
        assert.equal(await page.locator(".menu[open]").count(), 0);
        await summary.click();
        await page.locator(".menu a[href='#research']").click();
        assert.equal(new URL(page.url()).hash, "#research");
        await summary.click();
        await page.locator(".menu a[href='#reading']").click();
        assert.equal(new URL(page.url()).hash, "#reading");
        assert.equal(await page.locator(".menu[open]").count(), 0);
      }
      for (const path of ["docs/ACCEPTANCE_REPORT.md", "security/piiLeak.test.ts"])
        assert(
          links.some((url) => url.endsWith(path)),
          path,
        );
      const cases = ["komute", "vaani", "agent", "ocr", "vision"];
      assert.deepEqual(
        await page.locator("#work article").evaluateAll((nodes) => nodes.map((n) => n.id)),
        cases,
      );
      assert.deepEqual(
        await page.locator(".jump a").evaluateAll((nodes) => nodes.map((n) => n.hash.slice(1))),
        cases,
      );
      assert.match(await page.locator("#komute").innerText(), /Komute Local/);
      assert.match(await page.locator("#komute .report").innerText(), /prototype/i);
      assert.match(await page.locator("#ocr .story").innerText(), /research-inspired/i);
      assert.match(await page.locator("#komute").innerText(), /Indus Network/i);
      assert.match(await page.locator("#komute").innerText(), /contributor to its driver verification/i);
      assert.match(await page.locator("#komute").innerText(), /1.85/);
      assert.equal(await page.locator("#komute a[href$='/Komute-Local']").count(), 1);
      assert.match(await page.locator("#ocr").innerText(), /Lightning OCR/);
      // The familiar-source score misleads without the unseen-source score beside it.
      for (const part of [".story > strong", ".visual"])
        assert.match(await page.locator("#vision " + part).innerText(), /0\.995[^]*0\.556/);
      assert.match(await page.locator("#vision .story").innerText(), /not a working detector/);
      const panel = await page.locator("#vision .visual").boundingBox();
      const chart = await page.locator("#vision svg").boundingBox();
      const report = await page.locator("#vision .report").boundingBox();
      assert(chart.y >= panel.y && chart.y + chart.height <= report.y + 1, "Chart is clipped");
      assert(report.y + report.height <= panel.y + panel.height + 1, "Figures are clipped");
      assert.equal(await page.locator("#ocr a[href*='weight-space-programming']").count(), 1);
      for (const a of ["#komute", "#agent", "#ocr", "#vision"]) {
        await page.locator(".jump a[href='" + a + "']").click();
        assert.equal(new URL(page.url()).hash, a);
        await page
          .locator('.jump a[aria-current="location"][href="' + a + '"]')
          .waitFor({ timeout: 2000 });
        const box = await page.locator(a).boundingBox();
        assert(box.y >= 0 && box.y < 150);
      }
      assert.equal(await page.locator('a.resume[href="assets/resume.pdf"]').count(), 2);
      assert.equal(await page.locator(".hero .role").textContent(), "Target role · AI Full-Stack Engineer");
      assert.match(await page.title(), /AI Full-Stack Engineer/);
      const copy = await page.locator("body").innerText();
      // Komute is team work, and the linked prototype isn't in production.
      assert.doesNotMatch(copy, /built Komute’s|42%|Production verification/);
      assert.match(await page.locator("#vaani").innerText(), /313 passing tests/);
      for (const url of ["https://vaani-tutor.vercel.app/", "docs/INTEGRATION_GUIDE.md"])
        assert(
          links.some((link) => link.endsWith(url)),
          url,
        );
      assert.match(await page.locator("#about").innerText(), /Forward Deployed Engineer/);
      assert.match(await page.locator("#opensource").innerText(), /merged/i);
      assert.match(await page.locator(".intro").innerText(), /production software/);
      assert.match(await page.locator("#experience").innerText(), /four projects.*production release/i);
      await page.locator("#scenario").selectOption("mismatch");
      assert.match(await page.locator("#decision").innerText(), /REJECTED.*final/i);
      await page.locator("#scenario").selectOption("error");
      assert.match(await page.locator("#decision").innerText(), /never approves/i);
      await page.locator("#scenario").selectOption("retry");
      assert.match(await page.locator("#decision").innerText(), /new photo/i);
      const snapshots = page.locator(".snapshot input");
      const results = JSON.parse(fs.readFileSync("evidence/results.json", "utf8"));
      for (const [i, result] of results.entries()) {
        await snapshots.nth(i).check();
        assert.equal(await page.locator("#exact").textContent(), result.exact + "/24");
        assert.equal(
          await page.locator("#median").textContent(),
          result.median_s.toFixed(2) + " s",
        );
      }
      await snapshots.first().check();
      assert((await page.locator(".snapshot output").innerText()).includes("969.73"));
      await snapshots.nth(1).check();
      assert.equal(await page.locator(".snapshot output").innerText(), "518.25 MiB");
      await snapshots.last().check();
      assert((await page.locator(".snapshot output").innerText()).includes("455.73"));
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator(".portrait img").getAttribute("src"), "assets/2.jpeg");
      assert.equal(
        await page.locator(".portrait").evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
        "50%",
      );
      assert(await page.evaluate(() => document.fonts.check("32px Hand")));
      assert(
        await page
          .locator(".hero")
          .evaluate((el) => getComputedStyle(el, "::after").content.includes("Jaswanth")),
      );
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.evaluate(() =>
        Promise.all(
          [...document.images].map((img) => {
            img.loading = "eager";
            return img.decode();
          }),
        ),
      );
      assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), height);
      assert(await page.evaluate(() => document.fonts.check("500 20px DM")));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
      assert.match(await page.locator("#agent .story").innerText(), /247 of 250/);
      assert.equal(await page.locator(".opening").isVisible(), false);
      assert(
        await page.evaluate(() =>
          Array.from(document.links).every((a) =>
            a.getAttribute("href").startsWith("#")
              ? document.getElementById(a.hash.slice(1))
              : /^(https:|mailto:|file:)/.test(a.protocol),
          ),
        ),
      );
      assert(
        fs
          .readFileSync(await page.locator('a[href$=".pdf"]').first().getAttribute("href"))
          .toString("ascii", 0, 4) === "%PDF",
      );
      const toggle = page.getByRole("checkbox");
      await toggle.focus();
      for (const state of [false, true]) {
        await page.keyboard.press("Space");
        assert.equal(await toggle.isChecked(), state);
        assert.equal(await page.locator(".mask").isVisible(), state);
        assert.equal((await page.locator(".record").innerText()).includes("Alex Morgan"), !state);
      }
      const editor = page.locator("#example");
      await editor.fill("Call +12025550144 or a@example.org");
      assert.equal(await page.locator(".mask").textContent(), "Call [Phone] or [Email]");
      await editor.fill("<b>test</b>");
      assert.equal(await page.locator(".mask").textContent(), "<b>test</b>");
      assert.equal(await page.locator(".mask b").count(), 0);
      await page.locator(".story summary").first().click();
      assert(await page.locator("details[open]").count());
      assert.deepEqual(errors, []);
      console.log(width, "PASS");
      await page.close();
    }
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "no-preference",
    });
    await page.goto(pathToFileURL("index.html").href);
    const opening = page.locator(".opening");
    assert.equal(await opening.count(), 1);
    assert(await opening.isVisible());
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const mark = await page.locator(".logo").evaluate((el) => {
        const flight = el.getAnimations().find((a) => a.animationName === "dock");
        if (!flight) return null;
        flight.pause();
        return [350, 820, 1400].map((t) => {
          flight.currentTime = t;
          const { x, y, width, height } = el.getBoundingClientRect();
          return { cx: x + width / 2, cy: y + height / 2, width };
        });
      });
      assert(mark, "Header logo must carry the intro");
      const [start, mid, end] = mark;
      assert(Math.abs(start.cx - width / 2) < 3 && Math.abs(start.cy - 400) < 3);
      assert(start.width > 80 && start.width > mid.width && mid.width > end.width);
      assert(start.cx > mid.cx && mid.cx > end.cx && end.cx < width * 0.2 && end.cy < 70);
      await page.locator(".logo").evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
      if (width === 390) {
        await page.evaluate(() => sessionStorage.clear());
        await page.reload();
      }
    }
    assert.equal(await opening.evaluate((el) => getComputedStyle(el).pointerEvents), "none");
    await opening.waitFor({ state: "hidden", timeout: 1800 });
    assert(await page.locator(".intro h1").isVisible());
    const direct = await browser.newPage({ reducedMotion: "no-preference" });
    await direct.goto(pathToFileURL("index.html").href + "#ocr");
    assert.equal(await direct.locator(".opening").isVisible(), false);
    assert((await direct.locator(".logo").boundingBox()).width < 70);
    await direct.goto(pathToFileURL("index.html").href + "?keyboard");
    await direct.keyboard.press("Tab");
    assert(await direct.locator(".logo").evaluate((el) => document.activeElement === el));
    assert.equal(await direct.locator(".opening").isVisible(), false);
    assert((await direct.locator(".logo").boundingBox()).width < 70);
    await direct.close();
    console.log("Intro and direct links PASS");
    await page.reload();
    assert(await opening.isVisible(), "Refresh should replay the intro");
    await opening.waitFor({ state: "hidden", timeout: 2000 });
    const measure = async (fraction) =>
      page.evaluate(async (fraction) => {
        const article = document.querySelector("#komute");
        window.scrollTo({
          top: article.getBoundingClientRect().top + scrollY - innerHeight * fraction,
          behavior: "instant",
        });
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return getComputedStyle(article.querySelector(".visual")).clipPath;
      }, fraction);
    const entering = await measure(0.85);
    const settled = await measure(0.12);
    assert.notEqual(entering, settled);
    const chart = page.locator(".switches label").first();
    const chartFrame = async (fraction) =>
      chart.evaluate(async (label, fraction) => {
        window.scrollBy({
          top: label.getBoundingClientRect().top - innerHeight * fraction,
          behavior: "instant",
        });
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return getComputedStyle(label, "::after").clipPath;
      }, fraction);
    assert.notEqual(await chartFrame(0.91), await chartFrame(0.48));
    const researchFrame = (fraction) =>
      page.locator(".research-stats").first().evaluate(async (panel, fraction) => {
        window.scrollBy({
          top: panel.getBoundingClientRect().top - innerHeight * fraction,
          behavior: "instant",
        });
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return getComputedStyle(panel).clipPath;
      }, fraction);
    assert.notEqual(await researchFrame(0.88), await researchFrame(0.22));
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await researchFrame(0.88), "none");
    assert.equal(await chartFrame(0.91), "none");
    assert.equal(await measure(0.85), "none");
    console.log("Scroll reveal and reduced motion PASS");
    await page.close();
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
