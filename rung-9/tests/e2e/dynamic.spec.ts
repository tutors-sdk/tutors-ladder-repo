/**
 * Rung 8's three dynamic kinds in a real browser, anonymous, against the build: a quiz answered with
 * the keyboard alone, a notebook's cells, and a whiteboard drawn through its iframe (Excalidraw stood
 * in for: tests/e2e/excalidraw-stand-in.ts), each checked by axe in light, dark and high contrast.
 * Saving a whiteboard needs a session, so that is tests/e2e/signed-in/live.spec.ts.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures.ts";
import { frameScene, standInExcalidraw, whiteboardFrame } from "./excalidraw-stand-in.ts";

const COURSE = "localhost:4173";
const QUIZ = `/quiz/${COURSE}/topic-03/quiz-1`;
const NOTEBOOK = `/notebook/${COURSE}/topic-03/notebook-1`;
const WHITEBOARD = `/whiteboard/${COURSE}/topic-03/whiteboard-1`;

test.beforeEach(async ({ context }) => {
  await standInExcalidraw(context);
});

test("a quiz answered with the keyboard alone", async ({ page }) => {
  await page.goto(QUIZ);
  await expect(page.getByRole("heading", { level: 2, name: "Variables and values" })).toBeVisible();
  const group = page.getByRole("group", { name: /Which keyword declares a variable/ });

  // Tab reaches the group's radios; the arrow keys move between them, and choosing is selecting.
  await group.getByRole("radio", { name: "var" }).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(group.getByRole("radio", { name: "const" })).toBeChecked();
  await expect(group.getByRole("radio", { name: "const" })).toBeFocused();

  const next = page.getByRole("button", { name: /next/i });
  await next.focus();
  await page.keyboard.press("Enter");
  const second = page.getByRole("group", { name: /What does this print/ });
  await expect(second.locator("pre")).toContainText("console.log([1, 2, 3].map((x) => x * 2));");
  await second.getByRole("radio").nth(1).focus();
  await page.keyboard.press("Space");
  await expect(second.getByRole("radio").nth(1)).toBeChecked();

  await next.focus();
  await page.keyboard.press("Enter");
  const third = page.getByRole("group", { name: /can be read before the line/ });
  await third.getByRole("radio").first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(third.getByRole("radio", { name: "False" })).toBeChecked();

  const submit = page.getByRole("button", { name: /submit/i });
  await submit.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "You answered" })).toHaveText("You answered 2 of 3 questions correctly. 67%.");
  // Focus goes to the results' heading, so a screen reader starts there.
  await expect(page.getByRole("heading", { level: 2, name: /Results/ })).toBeFocused();
});

test("a notebook's cells, its saved output and its solution", async ({ page }) => {
  await page.goto(NOTEBOOK);
  const cells = page.locator('[id^="notebook-cell-"]');
  await expect(cells).toHaveCount(6);
  await expect(cells.nth(0).getByRole("heading", { name: "Basics" })).toBeVisible();
  await cells.nth(1).getByRole("button", { name: "Show saved output" }).click();
  await expect(cells.nth(1).locator(".notebook-outputs")).toContainText("hello");
  await expect(cells.nth(4)).not.toContainText("name = 'Ada'");
  await cells.nth(4).getByRole("button", { name: "Show Solution" }).click();
  await expect(cells.nth(4)).toContainText("name = 'Ada'");
  // The outline in the course navigation lists the headings.
  await expect(page.getByRole("complementary", { name: "Course navigation" }).getByText("Your turn")).toBeVisible();
  await expect(page.getByRole("button", { name: /^run\b/i })).toHaveCount(0);
});

test("a whiteboard shows its drawing, and an anonymous edit is not saved", async ({ page }) => {
  await page.goto(WHITEBOARD);
  await expect(page.getByRole("heading", { level: 1, name: "Sketch a request" })).toBeVisible();
  await expect.poll(() => frameScene(page)).toBe("rectangle,rectangle,arrow");
  await page.getByRole("button", { name: "Edit" }).click();
  await expect.poll(() => frameScene(page)).toContain("rectangle:");
  await expect(page.getByRole("status").filter({ hasText: "Sign in to save your edits" })).toBeVisible();
  const saves: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/whiteboard")) saves.push(request.method());
  });
  await whiteboardFrame(page)!.evaluate(() => (window as unknown as { draw: (e: unknown[]) => void }).draw([{ id: "r", type: "rectangle" }]));
  await page.waitForTimeout(2500);
  expect(saves).toEqual([]);
});

test.describe("accessibility", () => {
  const looks = [
    { name: "light", theme: "tutors", mode: "light" },
    { name: "dark", theme: "tutors", mode: "dark" },
    { name: "high contrast", theme: "high-contrast", mode: "light" }
  ];
  const pages: [string, string, (page: Page) => Promise<void>][] = [
    ["quiz", QUIZ, async (page) => void (await expect(page.getByRole("group").first()).toBeVisible())],
    ["notebook", NOTEBOOK, async (page) => void (await expect(page.locator("#notebook-cell-0")).toBeVisible())],
    ["whiteboard", WHITEBOARD, async (page) => void (await expect.poll(() => frameScene(page)).toBe("rectangle,rectangle,arrow"))]
  ];
  for (const look of looks) {
    for (const [kind, url, ready] of pages) {
      test(`axe finds no violation on a ${kind} page in ${look.name}`, async ({ page }) => {
        await page.addInitScript(([theme, mode]) => Object.assign(localStorage, { theme, modeCurrent: mode }), [look.theme, look.mode]);
        await page.goto(url);
        await expect(page.locator("html")).toHaveAttribute("data-theme", look.theme);
        await ready(page);
        await page.waitForLoadState("networkidle");
        // The iframe's page is Excalidraw's (here a stand-in), so axe reads the reader's page around it.
        const results = await new AxeBuilder({ page }).exclude(".whiteboard-canvas iframe").analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    }
  }
});
