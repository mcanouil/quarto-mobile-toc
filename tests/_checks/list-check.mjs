/**
 * Mobile TOC - List check
 * Check the state of the list while the sheet shows it.
 *
 * @license MIT
 * @copyright 2026 Mickaël Canouil
 * @author Mickaël Canouil
 */

import { openPage, tap, finish } from "./lib.mjs";

const [, , htmlPath, fixture] = process.argv;
if (!htmlPath || !fixture) {
  console.error("Usage: node mirror-check.mjs <html-file> <fixture-name>");
  process.exit(2);
}

const frames = (page, count) =>
  page.evaluate(
    (n) =>
      new Promise((done) => {
        const step = (left) => (left === 0 ? done() : requestAnimationFrame(() => step(left - 1)));
        step(n);
      }),
    count,
  );

const headingIds = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("#TOC a")].map((a) => a.getAttribute("href").slice(1)),
  );

const scrollTo = (page, id) =>
  page.evaluate((target) => {
    const el = document.getElementById(target);
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 10);
  }, id);

const openSheet = async (page) => {
  await page.locator(".mobile-toc-pill").click();
  await page.locator("#mobile-toc-sheet[open]").waitFor();
  await frames(page, 3);
};

const closeSheet = async (page) => {
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelector("#quarto-margin-sidebar nav#TOC > ul, #quarto-sidebar-toc-left nav#TOC > ul"));
};

const assertions = {
  async "toggle-clone"(page) {
    const state = await page.evaluate(() => ({
      clones: document.querySelectorAll("#quarto-toc-toggle nav#TOC").length,
      sheet: !!document.getElementById("mobile-toc-sheet"),
      clonePrecedes: !!(
        document.querySelector("#quarto-toc-toggle nav#TOC")?.compareDocumentPosition(
          document.querySelector("#quarto-margin-sidebar nav#TOC, #quarto-sidebar-toc-left nav#TOC"),
        ) & Node.DOCUMENT_POSITION_FOLLOWING
      ),
    }));
    tap("the toggle clone precedes the side table of contents", state.clones === 1 && state.clonePrecedes);
    tap("the sheet is built", state.sheet);

    await page.evaluate(() => {
      const link = document.querySelector("#quarto-margin-sidebar nav#TOC a, #quarto-sidebar-toc-left nav#TOC a");
      link.append(Object.assign(document.createElement("span"), { className: "probe", textContent: "x" }));
    });
    await openSheet(page);
    const shown = await page.evaluate(() => !!document.querySelector("#mobile-toc-sheet .probe"));
    tap("the sheet shows the list of the side table of contents, not the toggle clone", shown);
  },

  async collapsed(page) {
    const sheetState = async () => {
      const collapsed = await page.evaluate(() => document.querySelectorAll("#TOC ul.collapse:not(.show)").length);
      await openSheet(page);
      const state = await page.evaluate(() => {
        const links = [...document.querySelectorAll("#mobile-toc-sheet a")];
        return {
          hiddenLinks: links.filter((a) => a.getBoundingClientRect().height === 0).map((a) => a.getAttribute("href")),
          links: links.length,
        };
      });
      await closeSheet(page);
      return { collapsed, ...state };
    };

    const top = await sheetState();
    tap("the side table of contents collapses some lists", top.collapsed > 0, JSON.stringify(top));
    tap("every sheet link is visible at the top of the page", top.links > 6 && top.hiddenLinks.length === 0, JSON.stringify(top));

    const ids = await headingIds(page);
    await scrollTo(page, ids[ids.length - 1]);
    await frames(page, 3);
    const end = await sheetState();
    tap("every sheet link is visible after a scroll", end.hiddenLinks.length === 0, JSON.stringify(end));

    const stillCollapsed = await page.evaluate(() => document.querySelectorAll("#TOC ul.collapse:not(.show)").length);
    tap("the side table of contents still collapses some lists after the sheet closes", stillCollapsed > 0, `${stillCollapsed}`);

    await page.evaluate(() => {
      const list = document.querySelector("#TOC ul ul");
      list.classList.add("collapsing");
      list.style.height = "0px";
    });
    await openSheet(page);
    const animated = await page.evaluate(() =>
      [...document.querySelectorAll("#mobile-toc-sheet ul ul")].map((ul) => Math.round(ul.getBoundingClientRect().height)),
    );
    tap(
      "a list in a collapse animation keeps its height in the sheet",
      animated.length === 3 && animated.every((h) => h > 0),
      JSON.stringify(animated),
    );
  },

  async deep(page) {
    const ids = await headingIds(page);
    const current = () =>
      page.evaluate(() => {
        const links = [...document.querySelectorAll("#mobile-toc-sheet a[aria-current]")];
        const active = [...document.querySelectorAll("#mobile-toc-sheet a.active")];
        return {
          count: links.length,
          value: links[0]?.getAttribute("aria-current"),
          href: links[0]?.getAttribute("href"),
          active: active[active.length - 1]?.getAttribute("href"),
        };
      });

    // The second pass shows that Quarto still tracks the section after the list was moved once.
    for (const [position, id] of [["near the top", ids[2]], ["near the end", ids[ids.length - 2]]]) {
      await scrollTo(page, id);
      await page.waitForFunction((href) => [...document.querySelectorAll("#TOC a.active")].pop()?.getAttribute("href") === href, `#${id}`);
      const before = await page.evaluate(() => document.querySelector("#TOC > ul").outerHTML);
      await openSheet(page);
      const state = await current();
      tap(
        `the sheet marks only the section in view as current ${position}`,
        state.count === 1 && state.value === "location" && state.href === `#${id}` && state.active === state.href,
        JSON.stringify(state),
      );
      await closeSheet(page);
      const after = await page.evaluate(() => document.querySelector("#TOC > ul").outerHTML);
      tap(`the side list is unchanged after the sheet closes ${position}`, before === after);
    }
  },
};

const pageOptions = {
  "toggle-clone": {
    beforeLoad(page) {
      return page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const toggle = document.createElement("div");
          toggle.id = "quarto-toc-toggle";
          toggle.append(document.querySelector("nav#TOC").cloneNode(true));
          document.body.prepend(toggle);
        });
      });
    },
  },
};

const { page, close } = await openPage(htmlPath, { width: 360, ...pageOptions[fixture] });
try {
  if (!assertions[fixture]) {
    console.error(`mirror-check: unknown fixture "${fixture}".`);
    process.exit(2);
  }
  await assertions[fixture](page);
} finally {
  await close();
}
finish();
