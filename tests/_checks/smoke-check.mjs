/**
 * Mobile TOC - Smoke check
 * Check that the filter injects its options block and that the pill shows at 375px.
 *
 * @license MIT
 * @copyright 2026 Mickaël Canouil
 * @author Mickaël Canouil
 */

import { openPage, tap, finish } from "./lib.mjs";

const [, , htmlPath, fixture] = process.argv;
if (!htmlPath || !fixture) {
  console.error("Usage: node smoke-check.mjs <html-file> <fixture-name>");
  process.exit(2);
}

const assertions = {
  async page(page) {
    const options = await page.locator("#mobile-toc-options").count();
    tap("options block exists", options === 1, `found ${options}`);

    const pill = page.locator(".mobile-toc-pill").first();
    const visible = (await pill.count()) > 0 && (await pill.isVisible());
    tap("pill is visible at 375px", visible);
  },

  // Markup in the close label or in a heading stays text, and the page is complete.
  async "label-markup"(page) {
    const pill = page.locator(".mobile-toc-pill");
    tap("pill is visible at 375px", (await pill.count()) === 1 && (await pill.isVisible()));
    if ((await pill.count()) !== 1) return;
    await pill.click();

    const sheet = page.locator(".mobile-toc-sheet");
    const label = await sheet.locator(".mobile-toc-close").getAttribute("aria-label");
    tap("close label is the text as written", label === "Close <!--<script><img src=x onerror=alert(1)>", `got ${label}`);

    const links = await sheet.locator("nav a").allTextContents();
    tap(
      "markup in a heading stays text",
      links[0]?.trim() === "A heading with <!--, <script> and <img onerror>",
      `got ${links[0]}`,
    );
    const formatted = sheet.locator("nav a").nth(1);
    tap(
      "formatting in a heading is kept",
      (await formatted.locator("em, strong, code").count()) === 3,
      await formatted.innerHTML(),
    );
    const injected = await sheet.locator("script, img").count();
    tap("sheet holds no script or image element", injected === 0, `found ${injected}`);
  },
};

const run = assertions[fixture];
if (!run) {
  console.error(`Unknown fixture "${fixture}".`);
  process.exit(2);
}

const { page, close } = await openPage(htmlPath);
try {
  await run(page);
} finally {
  await close();
}
finish();
