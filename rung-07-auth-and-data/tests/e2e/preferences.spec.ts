/**
 * Rung 6 in a real browser: preferences across a real reload, the language and the page's `lang`,
 * axe on every kind of page in three looks, the keyboard through the tree, menus, sidebar and
 * calendar, reduced motion, and search from the words typed to the match highlighted.
 *
 * preferences.feature and finding.feature prove the same behaviour through the services and the
 * components. What is here is what only a browser has: layout, focus, a reload, computed styles,
 * the CSS Highlight API, and the accessibility tree axe reads.
 *
 * Like every browser test, these run offline and fail on a console error (./fixtures.ts).
 */
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures.ts";

const DEMO = "localhost:4173%2Fdemo-course";
const preferences = (page: Page) => page.getByRole("button", { name: "Preferences" });
const navigation = (page: Page) => page.getByRole("complementary", { name: "Course navigation" });

/** Wait for every running animation to finish: axe measures contrast on a dialog mid-fade otherwise. */
const settled = (page: Page) => page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));

/** Open the Preferences menu from the keyboard, and return its panel. */
async function openPreferences(page: Page): Promise<Locator> {
  await preferences(page).focus();
  await page.keyboard.press("Enter");
  const menu = page.locator(".preferences-menu");
  await expect(menu).toBeVisible();
  return menu;
}

test.describe("preferences", () => {
  // Wide enough for the reading-width switch, which hides when the panel is no wider than a comfortable line.
  test.use({ viewport: { width: 1600, height: 900 } });
  test("every preference survives a reload", async ({ page }) => {
    await page.goto("/lab/localhost:4173/topic-01/unit-1/book-a");
    const menu = await openPreferences(page);
    await menu.getByRole("button", { name: "Dark" }).click();
    await menu.getByRole("combobox", { name: "Theme" }).selectOption("high-contrast");
    await menu.getByRole("combobox", { name: "Code Style" }).selectOption("nord");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Full width" }).click();

    await page.reload();
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme", "high-contrast");
    await expect(html).toHaveClass(/dark/);
    await expect(html).toHaveAttribute("data-full-width-reading", "");
    await expect(page.getByRole("button", { name: "Full width" })).toHaveAttribute("aria-pressed", "true");
    const again = await openPreferences(page);
    await expect(again.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
    await expect(again.getByRole("combobox", { name: "Theme" })).toHaveValue("high-contrast");
    await expect(again.getByRole("combobox", { name: "Code Style" })).toHaveValue("nord");
  });

  test("corrupt stored preferences fall back to the defaults", async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.seeded) return;
      sessionStorage.seeded = "yes";
      Object.assign(localStorage, { theme: "festive", modeCurrent: "purple", cardStyle: "hexagonal", fullWidthReading: "maybe", codeTheme: "not-a-theme" });
      document.cookie = "locale=xx;path=/";
    });
    await page.goto("/lab/localhost:4173/topic-01/unit-1/book-a");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme", "tutors");
    await expect(html).not.toHaveClass(/dark/);
    await expect(html).toHaveAttribute("lang", "en");
    await expect(page.getByRole("button", { name: "Standard" })).toHaveAttribute("aria-pressed", "true");
    const menu = await openPreferences(page);
    await expect(menu.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
    await expect(menu.getByRole("combobox", { name: "Code Style" })).toHaveValue("auto");
    expect(await page.evaluate(() => ({ ...localStorage }))).toMatchObject({ theme: "tutors", modeCurrent: "light", cardStyle: "portrait" });
  });

  test("a language changes the labels and the page's lang, and survives a reload", async ({ page }) => {
    await page.goto("/course/localhost:4173");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const menu = await openPreferences(page);
    await menu.getByRole("combobox", { name: "Language" }).selectOption("fr");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("button", { name: "Préférences" })).toBeVisible();

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("button", { name: "Préférences" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Navigation du cours" }).getByRole("link", { name: "Accueil du cours" })).toBeVisible();
  });
});

test.describe("accessibility", () => {
  const pages: [string, string][] = [
    ["course", "/course/localhost:4173"],
    ["topic", "/topic/localhost:4173/topic-01"],
    ["lab", "/lab/localhost:4173/topic-01/unit-1/book-a"],
    ["note", `/note/${DEMO}/unit-1/note-1`],
    ["talk", `/talk/${DEMO}/unit-1/talk-2`],
    ["wall", `/wall/talk/${DEMO}`],
    ["search", `/search/${DEMO}?q=lecture`]
  ];
  const looks: { name: string; theme: string; mode: string }[] = [
    { name: "light", theme: "tutors", mode: "light" },
    { name: "dark", theme: "tutors", mode: "dark" },
    { name: "high contrast", theme: "high-contrast", mode: "light" }
  ];

  for (const look of looks) {
    for (const [kind, url] of pages) {
      test(`axe finds no violation on a ${kind} page in ${look.name}`, async ({ page }) => {
        await page.addInitScript(([theme, mode]) => Object.assign(localStorage, { theme, modeCurrent: mode }), [look.theme, look.mode]);
        await page.goto(url);
        await expect(page.locator("#main-content")).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("data-theme", look.theme);
        await page.waitForLoadState("networkidle");
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    }
    test(`axe finds no violation in the calendar, the course tree and Preferences in ${look.name}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date("2026-09-16T10:00:00Z"));
      await page.addInitScript(([theme, mode]) => Object.assign(localStorage, { theme, modeCurrent: mode }), [look.theme, look.mode]);
      await page.goto(`/course/${DEMO}`);
      await navigation(page).getByRole("button", { name: /Calendar|This week/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await settled(page);
      expect((await new AxeBuilder({ page }).include("[role=dialog]").analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      await page.keyboard.press("Escape");
      await navigation(page).getByRole("button", { name: /Open course tree/ }).click();
      await expect(page.getByRole("tree")).toBeVisible();
      await settled(page);
      expect((await new AxeBuilder({ page }).include("[role=dialog]").analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      await page.keyboard.press("Escape");
      await openPreferences(page);
      await settled(page);
      expect((await new AxeBuilder({ page }).include(".preferences-menu").analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});

test.describe("keyboard", () => {
  test("Preferences opens, works and closes by keyboard, and focus returns to its button", async ({ page }) => {
    await page.goto("/course/localhost:4173");
    const menu = await openPreferences(page);
    await page.keyboard.press("Tab");
    await expect(menu.locator(":focus")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(preferences(page)).toBeFocused();
  });

  test("the course tree opens, moves and follows a link by keyboard, and closing it returns focus", async ({ page }) => {
    await page.goto(`/course/${DEMO}`);
    const trigger = navigation(page).getByRole("button", { name: /Open course tree/ });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const tree = page.getByRole("tree");
    await expect(tree).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tree).toBeHidden();
    await expect(trigger).toBeFocused();

    // Into the tree from the dialog's own controls, as a keyboard user would arrive.
    await page.keyboard.press("Enter");
    await expect(tree).toBeVisible();
    const unit = page.getByRole("button", { name: /^Unit at the Course Root 3/ });
    for (let i = 0; i < 6 && !(await unit.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(unit).toBeFocused();
    const branch = tree.getByRole("treeitem").filter({ has: unit });
    await expect(branch).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("ArrowRight");
    await expect(branch).toHaveAttribute("aria-expanded", "true");
    // Only that unit opens: the demo course has two other units with the id `unit-1`.
    await expect(tree.locator('[role="treeitem"][aria-expanded="true"]')).toHaveCount(1);
    await page.keyboard.press("ArrowDown");
    await expect(tree.getByRole("treeitem", { name: /Lecture 1/ })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(tree.getByRole("treeitem", { name: /Lecture 2/ })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(tree.getByRole("link", { name: /Lecture 2/ })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/talk/${DEMO}/unit-1/talk-2`);
    await expect(tree).toBeHidden();
  });

  test("the calendar opens on this week by keyboard, and closing it returns focus", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-09-16T10:00:00Z"));
    await page.goto(`/course/${DEMO}`);
    const trigger = navigation(page).getByRole("button", { name: /This week · Topic with no Units/ });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('tr[aria-current="date"]')).toContainText("Topic with no Units");
    await expect(dialog.locator(":focus")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("on a phone, the navigation sidebar opens and closes by keyboard, and focus returns", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/course/${DEMO}`);
    const trigger = page.getByRole("button", { name: "Navigation" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: /Course home/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test.describe("motion and themes", () => {
  test("reduced motion stops transitions; without it they run", async ({ browser }) => {
    const durationOf = async (reducedMotion: "reduce" | "no-preference") => {
      const context = await browser.newContext({ reducedMotion, baseURL: "http://localhost:4173" });
      const page = await context.newPage();
      await page.goto("/course/localhost:4173");
      const duration = await page.locator(".resource-card").first().evaluate((el) => getComputedStyle(el).transitionDuration);
      await context.close();
      return duration.split(",").map((part) => parseFloat(part));
    };
    expect(Math.max(...(await durationOf("no-preference")))).toBeGreaterThan(0.05);
    expect(Math.max(...(await durationOf("reduce")))).toBeLessThan(0.001);
  });

  test("the themes' stylesheets reach the page: high contrast has its own colours", async ({ page }) => {
    // A theme's colours are custom properties in @tutors/themes' own stylesheets. If app.css lost
    // the import, every theme would draw in Skeleton's colours and nothing else would fail.
    const primaryIn = async (theme: string) => {
      await page.evaluate((name) => document.documentElement.setAttribute("data-theme", name), theme);
      return page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-primary-500").trim());
    };
    await page.goto("/course/localhost:4173");
    const tutors = await primaryIn("tutors");
    const contrast = await primaryIn("high-contrast");
    expect(tutors).not.toBe("");
    expect(contrast).not.toBe("");
    expect(contrast).not.toBe(tutors);
  });
});

test.describe("search", () => {
  test("Ctrl+K searches as you type, and Enter opens the result in the same course with the words highlighted", async ({ page }) => {
    await page.goto(`/course/${DEMO}`);
    await expect(page.getByTestId("title")).toHaveText("Layout Demo Course");
    await page.locator("body").press("Control+k");
    const palette = page.getByRole("dialog", { name: "Search this course" });
    await expect(palette).toBeVisible();
    await page.keyboard.type("marp");
    await expect(palette.getByRole("option").first()).toContainText("Lecture 2 (Marp)");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/talk/${DEMO}/unit-1/talk-2?highlight=marp`);
    await expect(page.getByTestId("title")).toHaveText("Layout Demo Course");
    await expect.poll(() => page.evaluate(() => (CSS as unknown as { highlights: Map<string, Set<Range>> }).highlights.get("search")?.size ?? 0)).toBeGreaterThan(0);
  });

  test("the Resources page finds a resource and opens it in the same course", async ({ page }) => {
    await page.goto(`/course/${DEMO}`);
    await navigation(page).getByRole("link", { name: /Resources/ }).click();
    await expect(page).toHaveURL(`/search/${DEMO}`);
    await page.getByLabel("Enter search term:").fill("depth");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/search/${DEMO}?q=depth`);
    const result = page.locator('.search-results [data-testid="card"]').filter({ hasText: "Note at depth" });
    await expect(result).toBeVisible();
    await result.locator("a.resource-link").click();
    await expect(page).toHaveURL(/\/note\/localhost:4173%2Fdemo-course\/unit-2\/.*note-1\?highlight=depth$/);
    await expect(page.getByTestId("title")).toHaveText("Layout Demo Course");
    await expect.poll(() => page.evaluate(() => (CSS as unknown as { highlights: Map<string, Set<Range>> }).highlights.get("search")?.size ?? 0)).toBeGreaterThan(0);
  });

  test("the search page links the walls, and a wall opens", async ({ page }) => {
    await page.goto(`/search/${DEMO}`);
    await page.getByText("Resources", { exact: true }).last().click();
    await page.getByRole("link", { name: "All talks in the course" }).click();
    await expect(page).toHaveURL(`/wall/talk/${DEMO}`);
    await expect(page.getByTestId("card")).toHaveCount(3);
  });

  test("a course chosen with ?course= survives the course navigation and the tree", async ({ page }) => {
    await page.goto("/?course=/demo-course/tutors.json");
    await expect(page).toHaveURL(`/course/${DEMO}`);
    await navigation(page).getByRole("link", { name: /Resources/ }).click();
    await expect(page).toHaveURL(`/search/${DEMO}`);
    await navigation(page).getByRole("button", { name: /Open course tree/ }).click();
    await page.getByRole("button", { name: /^Unit at the Course Root/ }).click();
    await page.getByRole("tree").getByRole("link", { name: /Note 1/ }).click();
    await expect(page).toHaveURL(`/note/${DEMO}/unit-1/note-1`);
    await expect(page.getByTestId("title")).toHaveText("Layout Demo Course");
  });
});
