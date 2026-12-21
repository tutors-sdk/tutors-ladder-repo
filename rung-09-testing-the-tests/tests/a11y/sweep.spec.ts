/**
 * The accessibility baseline: axe over every kind of page the reader draws, in each of its looks.
 *
 * Rung 8's browser tests already ask axe about the pages they open, and expect nothing. They open
 * the pages a journey passes through, so a kind of page no journey visits is never asked about. This
 * sweep visits one page of every route the reader has (and the reader's home page and its page for a
 * course that does not exist), in light, dark and high contrast, and asks axe about WCAG 2.x A and
 * AA. What it finds is compared with reports/a11y-known-violations.txt:
 *
 *   - a violation the file does not list fails: something got worse;
 *   - a line the file lists that axe no longer finds fails too, as stale, so the file only shrinks
 *     as pages are fixed. `pnpm check:ratchets` refuses a line added to it.
 *
 * It runs against the anonymous build (port 4173), as its own Playwright project, `a11y`. It waits
 * for the page's own content and for its animations to finish, never for `networkidle`: the
 * signed-in reader holds keepalive requests open, and a check that only works on some pages is a
 * trap for the next person to copy it (tools/scripts/checks/ladder-lessons.ts refuses it here).
 */
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../e2e/fixtures.ts";
import { standInExcalidraw } from "../e2e/excalidraw-stand-in.ts";

const BASELINE = new URL("../../reports/a11y-known-violations.txt", import.meta.url);
const known = readFileSync(BASELINE, "utf8")
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"));

const MINIMAL = "localhost:4173";
const DEMO = "localhost:4173%2Fdemo-course";

/** One page of every kind, and what shows that it has drawn. */
const PAGES: [kind: string, url: string, ready: (page: Page) => Promise<unknown>][] = [
  ["home", "/", (page) => expect(page.locator("main, #main-content").first()).toBeVisible()],
  ["course", `/course/${DEMO}`, main],
  ["topic", `/topic/${MINIMAL}/topic-01`, main],
  ["topic with panels", `/topic/${DEMO}/side-unit/topic-03`, main],
  ["lab", `/lab/${MINIMAL}/topic-01/unit-1/book-a`, main],
  ["note", `/note/${DEMO}/unit-1/note-1`, main],
  ["talk", `/talk/${DEMO}/unit-1/talk-2`, main],
  ["panel talk", `/paneltalk/${DEMO}/side-unit/topic-03/paneltalk-1`, main],
  ["video", `/video/${DEMO}/side-unit/topic-03/panelvideo-1`, main],
  ["tutorial", `/tutorial/${DEMO}/side-unit/topic-02/unit-2/tutorial-1`, main],
  ["quiz", `/quiz/${MINIMAL}/topic-03/quiz-1`, (page) => expect(page.getByRole("group").first()).toBeVisible()],
  ["notebook", `/notebook/${MINIMAL}/topic-03/notebook-1`, (page) => expect(page.locator("#notebook-cell-0")).toBeVisible()],
  ["whiteboard", `/whiteboard/${MINIMAL}/topic-03/whiteboard-1`, main],
  ["wall of talks", `/wall/talk/${DEMO}`, main],
  ["wall of labs", `/wall/lab/${DEMO}`, main],
  ["search", `/search/${DEMO}?q=lecture`, main],
  ["a course that does not exist", `/course/localhost:4173%2Fno-such-course`, (page) => expect(page.locator("body")).toContainText(/not|error|404/i)]
];

const LOOKS = [
  { name: "light", theme: "tutors", mode: "light" },
  { name: "dark", theme: "tutors", mode: "dark" },
  { name: "high contrast", theme: "high-contrast", mode: "light" }
];

function main(page: Page) {
  return expect(page.locator("#main-content")).toBeVisible();
}

const settled = (page: Page) => page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));

test.beforeEach(async ({ context }) => {
  await standInExcalidraw(context);
});

for (const look of LOOKS) {
  for (const [kind, url, ready] of PAGES) {
    test(`axe on the ${kind} page in ${look.name} matches the baseline`, async ({ page, errors }) => {
      await page.addInitScript(([theme, mode]) => Object.assign(localStorage, { theme, modeCurrent: mode }), [look.theme, look.mode]);
      await page.goto(url);
      await ready(page);
      await settled(page);
      // The whiteboard's iframe is Excalidraw's page (here a stand-in), not the reader's.
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).exclude(".whiteboard-canvas iframe").analyze();
      const found = results.violations.map((v) => `${v.id}: ${kind} (${look.name})`).sort();
      const listed = known.filter((line) => line.endsWith(`: ${kind} (${look.name})`)).sort();
      expect(
        { new: found.filter((line) => !listed.includes(line)), stale: listed.filter((line) => !found.includes(line)) },
        "a new violation (fix it) or a listed one axe no longer finds (delete its line)"
      ).toEqual({ new: [], stale: [] });
      // A page for a course that does not exist logs the failed fetch; that is the page working.
      if (kind === "a course that does not exist") errors.length = 0;
    });
  }
}
