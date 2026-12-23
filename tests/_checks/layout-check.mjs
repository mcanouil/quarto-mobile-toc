/**
 * Mobile TOC - Layout check
 * Check the styling contract: size, placement, theme variables, scrolling, motion and print.
 *
 * @license MIT
 * @copyright 2026 Mickaël Canouil
 * @author Mickaël Canouil
 */

import { openPage, tap, finish } from "./lib.mjs";

const [, , htmlPath, fixture] = process.argv;
if (!htmlPath || !fixture) {
  console.error("Usage: node layout-check.mjs <html-file> <fixture-name>");
  process.exit(2);
}

const frames = (page, count = 3) =>
  page.evaluate(
    (n) =>
      new Promise((done) => {
        const step = (left) => (left === 0 ? done() : requestAnimationFrame(() => step(left - 1)));
        step(n);
      }),
    count,
  );

const pillBox = (page) => page.locator(".mobile-toc-pill").evaluate((el) => {
  const { left, right, top, bottom, width, height } = el.getBoundingClientRect();
  return { left, right, top, bottom, width, height, vw: innerWidth, vh: innerHeight };
});

const resolvedBodyBg = (page) =>
  page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.backgroundColor = "var(--bs-body-bg)";
    document.body.append(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  });

const pillStyle = (page, property) =>
  page.locator(".mobile-toc-pill").evaluate((el, name) => getComputedStyle(el)[name], property);

const openSheet = async (page) => {
  await page.locator(".mobile-toc-pill").click();
  await page.locator(".mobile-toc-sheet[open]").waitFor();
  await frames(page, 20);
};

const assertions = {
  async page(page, collected) {
    const box = await pillBox(page);
    tap("pill is at least 44px tall", box.height >= 44, `height ${box.height}`);
    const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    tap(
      "pill sits in the bottom-right corner",
      Math.abs(box.vw - box.right) <= rem + 1 && Math.abs(box.vh - box.bottom) <= rem + 1,
      JSON.stringify(box),
    );
    tap("pill is visible without a page error", await page.locator(".mobile-toc-pill").isVisible() && collected.errors.length === 0, collected.errors.join("; "));

    const bodyBg = await resolvedBodyBg(page);
    const bg = await pillStyle(page, "backgroundColor");
    tap("pill background defaults to the body background", bg === bodyBg, `${bg} vs ${bodyBg}`);
    const upper = await pillStyle(page, "textTransform");
    tap("pill text is not upper-cased", upper === "none", upper);
    const shadow = await pillStyle(page, "boxShadow");
    tap("pill shadow defaults to the built-in shadow", shadow === "rgba(0, 0, 0, 0.15) 0px 2px 8px 0px", shadow);

    const label = () =>
      page.locator(".mobile-toc-pill-label").evaluate((el) => {
        const { width, height } = el.getBoundingClientRect();
        return { width, height };
      });
    const small = await label();
    tap("pill shows its icon only on a phone", small.width <= 1 && small.height <= 1, JSON.stringify(small));
    tap("pill is a 44px square on a phone", Math.abs(box.width - 44) < 0.5 && Math.abs(box.height - 44) < 0.5, JSON.stringify(box));
    const icon = await page.locator(".mobile-toc-pill > i").evaluate((el) => {
      const { left, right } = el.getBoundingClientRect();
      const pill = el.parentElement.getBoundingClientRect();
      return { before: left - pill.left, after: pill.right - right };
    });
    tap("icon is in the middle of the small pill", Math.abs(icon.before - icon.after) < 1, JSON.stringify(icon));
    const name = await page.locator(".mobile-toc-pill-label").textContent();
    const named = await page.getByRole("button", { name, exact: true }).count();
    tap("small pill keeps its label as its name", name.length > 0 && named === 1, `${named} buttons with the name ${name}`);
    await page.setViewportSize({ width: 430, height: 667 });
    const full = await label();
    tap("pill shows its label on a wider screen", full.width > 20 && full.height > 5, JSON.stringify(full));
    await page.setViewportSize({ width: 375, height: 667 });

    await page.emulateMedia({ reducedMotion: "reduce" });
    const duration = await page.locator(".mobile-toc-sheet").evaluate((el) => getComputedStyle(el).transitionDuration);
    tap("reduced motion removes the sheet transition", /^0s(, 0s)*$/.test(duration), duration);
    await page.emulateMedia({ reducedMotion: "no-preference" });

    await page.emulateMedia({ media: "print" });
    const displays = await page.evaluate(() =>
      [".mobile-toc-pill", ".mobile-toc-sheet"].map((s) => getComputedStyle(document.querySelector(s)).display),
    );
    tap("pill and sheet are hidden in print", displays.every((d) => d === "none"), displays.join(", "));
    const printPadding = await page.evaluate(() => getComputedStyle(document.body).paddingBottom);
    tap("body has no pill clearance in print", printPadding === "0px", printPadding);
    await page.emulateMedia({ media: "screen" });
  },

  async end(page) {
    const padding = await page.evaluate(() => {
      const root = document.documentElement;
      const before = getComputedStyle(document.body).paddingBottom;
      root.style.setProperty("--mobile-toc-offset-y", "100px");
      const shifted = getComputedStyle(document.body).paddingBottom;
      root.style.removeProperty("--mobile-toc-offset-y");
      return { before, shifted };
    });
    tap("the body padding does not follow the pill offset", padding.before === padding.shifted, JSON.stringify(padding));

    const focused = await page.evaluate(() => {
      document.documentElement.style.removeProperty("scroll-padding-bottom");
      const focusable = [...document.querySelectorAll("a[href], button, input, select, textarea, [tabindex]")].filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.closest(".mobile-toc-pill, .mobile-toc-sheet") &&
          el.getClientRects().length > 0,
      );
      const last = focusable[focusable.length - 1];
      last?.focus();
      return !!last && document.activeElement === last;
    });
    tap("the last focusable element takes focus", focused);
    if (!focused) return;
    await frames(page, 20);
    const state = await page.evaluate(() => {
      const last = document.activeElement;
      const box = last.getBoundingClientRect();
      const pill = document.querySelector(".mobile-toc-pill").getBoundingClientRect();
      return {
        target: `${last.tagName} ${last.textContent.trim().slice(0, 30)}`,
        targetBottom: Math.round(box.bottom),
        pillTop: Math.round(pill.top),
        sameColumn: box.right > pill.left && box.left < pill.right,
        overlaps: box.bottom > pill.top && box.top < pill.bottom,
        scrolledToEnd: Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1,
      };
    });
    tap("the last focusable element shares a column with the pill", state.sameColumn, JSON.stringify(state));
    tap("the last focusable element of the page is at the end of the page", state.scrolledToEnd, JSON.stringify(state));
    tap("the last focusable element is clear of the pill", !state.overlaps, JSON.stringify(state));
  },

  async "forced-colours"(page) {
    await page.emulateMedia({ forcedColors: "active" });
    await page.evaluate(() => {
      const heading = document.querySelector("section.level2 > h2");
      window.scrollTo(0, heading.getBoundingClientRect().top + window.scrollY - 10);
    });
    await page.waitForFunction(() => document.querySelector("nav#TOC a.active"));
    await openSheet(page);

    const highlight = await page.evaluate(() => {
      const probe = document.createElement("div");
      document.body.append(probe);
      probe.style.color = "Highlight";
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return colour;
    });

    const marker = async (direction) => {
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, direction);
      await page.waitForFunction(
        ([value, colour]) => {
          const style = getComputedStyle(document.querySelector("#mobile-toc-sheet a.active"));
          const side = value === "rtl" ? style.borderRightWidth : style.borderLeftWidth;
          return parseFloat(side) > 0 && style.borderInlineStartColor === colour;
        },
        [direction, highlight],
      );
      return page.evaluate((direction) => {
        const active = document.querySelector("#mobile-toc-sheet a.active");
        const style = getComputedStyle(active);
        const depth = (el) => {
          let count = 0;
          for (let node = el.parentElement; node; node = node.parentElement) if (node.tagName === "UL") count += 1;
          return count;
        };
        const contentEdge = (el) => {
          const box = el.getBoundingClientRect();
          const css = getComputedStyle(el);
          return direction === "rtl"
            ? box.right - parseFloat(css.borderRightWidth) - parseFloat(css.paddingRight)
            : box.left + parseFloat(css.borderLeftWidth) + parseFloat(css.paddingLeft);
        };
        const sibling = [...document.querySelectorAll("#mobile-toc-sheet a:not(.active)")].find(
          (el) => depth(el) === depth(active),
        );
        return {
          start: parseFloat(style.borderInlineStartWidth),
          colour: style.borderInlineStartColor,
          left: parseFloat(style.borderLeftWidth),
          right: parseFloat(style.borderRightWidth),
          offset: sibling ? Math.abs(contentEdge(active) - contentEdge(sibling)) : null,
        };
      }, direction);
    };

    for (const [direction, side, other] of [
      ["ltr", "left", "right"],
      ["rtl", "right", "left"],
    ]) {
      const m = await marker(direction);
      const name = direction === "ltr" ? "left-to-right" : "right-to-left";
      tap(`active link marker is Highlight in ${direction === "ltr" ? "forced colours" : name}`, m.start > 0 && m.colour === highlight, `${JSON.stringify(m)} ${highlight}`);
      tap(`active link marker is on the ${side} in ${name}`, m[side] > 0 && m[other] === 0, JSON.stringify(m));
      tap(`active link text stays aligned with other links in ${name}`, m.offset !== null && m.offset <= 0.5, JSON.stringify(m));
    }
    await marker("ltr");
  },

  async long(page) {
    await openSheet(page);
    const metrics = await page.locator(".mobile-toc-sheet").evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      vh: innerHeight,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    }));
    tap("sheet height is at most 70% of the viewport", metrics.height <= metrics.vh * 0.7 + 1, JSON.stringify(metrics));
    tap("sheet scrolls", metrics.scrollHeight > metrics.clientHeight, JSON.stringify(metrics));

    await page.locator(".mobile-toc-sheet").evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await frames(page);
    const before = await page.evaluate(() => scrollY);
    const box = await page.locator(".mobile-toc-sheet").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 400);
    await frames(page, 10);
    const after = await page.evaluate(() => scrollY);
    tap("wheel at the sheet end does not scroll the page", before === after, `${before} -> ${after}`);

    await page.mouse.move(box.x + box.width / 2, box.y / 2);
    await page.mouse.wheel(0, 400);
    await frames(page, 10);
    const behind = await page.evaluate(() => scrollY);
    tap("wheel over the backdrop does not scroll the page", before === behind, `${before} -> ${behind}`);

    await page.keyboard.press("Escape");
    await page.mouse.wheel(0, 400);
    await frames(page, 10);
    const released = await page.evaluate(() => scrollY);
    tap("the page scrolls again once the sheet is closed", released > before, `${before} -> ${released}`);
    await page.evaluate(() => {
      const heading = document.querySelectorAll("main h2")[34];
      heading.scrollIntoView();
    });
    await page.waitForFunction(() => document.querySelector("nav#TOC a.active")?.getAttribute("href") === "#heading-35");
    await openSheet(page);
    const visible = await page.evaluate(() => {
      const sheet = document.querySelector(".mobile-toc-sheet");
      const link = sheet.querySelector("a.active");
      if (!link) return { found: false };
      const s = sheet.getBoundingClientRect();
      const l = link.getBoundingClientRect();
      return { found: true, inside: l.top >= s.top && l.bottom <= s.bottom, link: l.toJSON(), sheet: s.toJSON() };
    });
    tap("active link is inside the open sheet", visible.found && visible.inside, JSON.stringify(visible));

    await page.keyboard.press("Escape");
    const padding = () => page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingBottom);
    const pillPadding = await padding();
    tap("root has a bottom scroll padding while the pill exists", !["0px", "auto"].includes(pillPadding), pillPadding);
    await page.evaluate(() => {
      const target = document.createElement("button");
      target.id = "focus-target";
      target.textContent = "Focus target";
      target.style.display = "block";
      target.style.width = "100%";
      const headings = [...document.querySelectorAll("main h2")];
      headings.at(Math.floor(headings.length / 2)).before(target);
    });
    await page.evaluate(() => {
      const target = document.querySelector("#focus-target");
      scrollTo(0, target.getBoundingClientRect().top + scrollY - innerHeight + 10);
      target.focus();
    });
    await frames(page, 20);
    const rects = await page.evaluate(() => ({
      pill: document.querySelector(".mobile-toc-pill").getBoundingClientRect().toJSON(),
      target: document.querySelector("#focus-target").getBoundingClientRect().toJSON(),
    }));
    const overlaps =
      rects.target.left < rects.pill.right &&
      rects.target.right > rects.pill.left &&
      rects.target.top < rects.pill.bottom &&
      rects.target.bottom > rects.pill.top;
    tap("focused element scrolled into view does not sit under the pill", !overlaps, JSON.stringify(rects));

    await page.setViewportSize({ width: 1200, height: 800 });
    await page.waitForFunction(() => !document.querySelector(".mobile-toc-pill"));
    const widePadding = await padding();
    tap("scroll padding is back to its default without the pill", ["0px", "auto"].includes(widePadding), widePadding);
  },

  async custom(page) {
    const bg = await pillStyle(page, "backgroundColor");
    tap("pill background follows --mobile-toc-bg", bg === "rgb(1, 2, 3)", bg);
    const box = await pillBox(page);
    tap("pill right gap follows --mobile-toc-inset-inline", Math.abs(box.vw - box.right - 40) < 0.5, JSON.stringify(box));
    const shadow = await pillStyle(page, "boxShadow");
    tap("pill shadow follows --mobile-toc-shadow", shadow === "rgb(1, 2, 3) 1px 2px 3px 0px", shadow);
    const ring = (selector) =>
      page.locator(selector).first().evaluate((el) => {
        el.focus({ focusVisible: true });
        return getComputedStyle(el).outlineColor;
      });
    await page.keyboard.press("Tab");
    const pillRing = await ring(".mobile-toc-pill");
    tap("pill focus ring follows --mobile-toc-pill-focus", pillRing === "rgb(10, 11, 12)", pillRing);
    await openSheet(page);
    const sheetShadow = await page.locator(".mobile-toc-sheet").evaluate((el) => getComputedStyle(el).boxShadow);
    tap("sheet shadow follows --mobile-toc-sheet-shadow", sheetShadow === "rgb(4, 5, 6) 0px -1px 2px 0px", sheetShadow);
    const backdrop = await page.locator(".mobile-toc-sheet").evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor);
    tap("backdrop follows --mobile-toc-backdrop", backdrop === "rgb(7, 8, 9)", backdrop);
    const closeRing = await ring(".mobile-toc-close");
    tap("sheet focus ring follows --mobile-toc-accent", closeRing === "rgb(13, 14, 15)", closeRing);
  },

  async "dark-fallback"(page) {
    await page.evaluate(() => window.quartoToggleColorScheme());
    await frames(page, 5);
    await page.evaluate(() => scrollTo(0, document.querySelectorAll("main h2")[1].getBoundingClientRect().top + scrollY - 20));
    await frames(page, 20);
    await openSheet(page);
    const colours = await page.evaluate(() => {
      const link = document.querySelector("#mobile-toc-sheet a.active");
      const probe = document.createElement("canvas").getContext("2d");
      const rgb = (value) => {
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = "#000";
        probe.fillStyle = value;
        probe.fillRect(0, 0, 1, 1);
        return [...probe.getImageData(0, 0, 1, 1).data.slice(0, 3)];
      };
      const style = getComputedStyle(link);
      return { found: !!link, text: rgb(style.color), background: rgb(style.backgroundColor), raw: [style.color, style.backgroundColor] };
    });
    const luminance = (channels) => {
      const [r, g, b] = channels.map((c) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [hi, lo] = [luminance(colours.text), luminance(colours.background)].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    tap("active link is found in the open sheet", colours.found);
    tap("active link text has 4.5:1 contrast without --bs-tertiary-bg", ratio >= 4.5, `${ratio.toFixed(2)} ${JSON.stringify(colours.raw)}`);
  },

  async dark(page) {
    const lightBg = await pillStyle(page, "backgroundColor");
    await page.evaluate(() => window.quartoToggleColorScheme());
    await frames(page, 5);
    const bodyBg = await resolvedBodyBg(page);
    const bg = await pillStyle(page, "backgroundColor");
    tap("pill background follows the toggled colour scheme", bg === bodyBg && bg !== lightBg, `${lightBg} -> ${bg} vs ${bodyBg}`);
  },
};

const run = assertions[fixture];
if (!run) {
  console.error(`Unknown fixture "${fixture}".`);
  process.exit(2);
}

const collected = { errors: [] };
const { page, close } = await openPage(htmlPath, {
  beforeLoad: (p) => p.on("pageerror", (error) => collected.errors.push(error.message)),
});
try {
  await run(page, collected);
} finally {
  await close();
}
finish();
