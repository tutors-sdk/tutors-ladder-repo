/**
 * Following the course, in a real browser, against the real build.
 *
 * navigation.feature already follows every card through the route loads. What only a browser
 * can add is everything between the parts: that SvelteKit's router matches the href a card
 * really carries, that a page reloaded at its own URL (a deep link, opened cold) finds its
 * course again, that the back button works, that `%2F` in a course id survives the router, and
 * that pdf.js, Marp and the styles actually run.
 *
 * Like every browser test, these run offline and fail on a console error (./fixtures.ts).
 */
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures.ts";

const card = (page: Page, title: string) => page.getByTestId("card").filter({ hasText: title }).locator("a.resource-link");
// From rung 6 a wide screen lists a lab's steps in the course navigation column, as upstream; the
// disclosure in the page is for narrow screens only.
const steps = (page: Page, text: string) => page.getByRole("complementary", { name: "Course navigation" }).getByText(text);

test("home → topic → lab → next step → back", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/course/localhost:4173");
  await expect(page.getByTestId("title")).toHaveText("Minimal Course");

  await card(page, "Simple Units").click();
  await expect(page).toHaveURL("/topic/localhost:4173/topic-01");
  await expect(page.getByTestId("unit-panel").first()).toContainText("Main Lesson");

  await card(page, "Lab-01").click();
  await expect(page).toHaveURL("/lab/localhost:4173/topic-01/unit-1/book-a");
  await expect(page.locator("#lab-panel")).toContainText("Objectives");
  await expect(steps(page, "Steps · 1 / 4")).toBeVisible();

  await page.getByRole("link", { name: /Next/ }).click();
  await expect(page).toHaveURL(/\/lab\/localhost:4173\/topic-01\/unit-1\/book-a\/[^/]+$/);
  await expect(steps(page, "Steps · 2 / 4")).toBeVisible();
  await expect(page.getByRole("link", { name: /Previous/ })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL("/lab/localhost:4173/topic-01/unit-1/book-a");
  await expect(steps(page, "Steps · 1 / 4")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/topic/localhost:4173/topic-01");
  await expect(page.getByTestId("title")).toHaveText("Minimal Course");
});

test("a deep link to a lab step, opened cold, shows that step of that course", async ({ page }) => {
  // Find the third step's URL the way a reader would have, then open it in a fresh page.
  await page.goto("/lab/localhost:4173/topic-01/unit-1/book-a");
  await page.getByRole("link", { name: /Next/ }).click();
  await page.getByRole("link", { name: /Next/ }).click();
  await expect(steps(page, "Steps · 3 / 4")).toBeVisible();
  const deepLink = page.url();

  const cold = await page.context().newPage();
  await cold.goto(deepLink);
  await expect(steps(cold, "Steps · 3 / 4")).toBeVisible();
  await expect(cold.getByTestId("title")).toHaveText("Minimal Course");
  await expect(cold).toHaveTitle("Minimal Course");
  await expect(cold.getByRole("navigation", { name: "Breadcrumbs" })).toContainText("Lab-01");
  await cold.close();
});

test("a course chosen with ?course= survives following its cards", async ({ page }) => {
  await page.goto("/?course=/demo-course/tutors.json");
  await expect(page).toHaveURL("/course/localhost:4173%2Fdemo-course");
  await expect(page.getByTestId("title")).toHaveText("Layout Demo Course");

  await card(page, "Topic with no Units").click();
  await expect(page).toHaveURL("/topic/localhost:4173%2Fdemo-course/side-unit/topic-03");
  await expect(page.getByTestId("title")).toHaveText("Layout Demo Course");

  await card(page, "Lecture 3").click();
  await expect(page).toHaveURL("/talk/localhost:4173%2Fdemo-course/side-unit/topic-03/talk-1");
  await expect(page.getByTestId("title")).toHaveText("Layout Demo Course");

  // And the same URL reloaded: the id in the path is all the reader needs to find the course.
  await page.reload();
  await expect(page.getByTestId("title")).toHaveText("Layout Demo Course");
});

test("a talk draws its PDF with pdf.js, and Marp slides draw from markdown", async ({ page }) => {
  await page.goto("/talk/localhost:4173/topic-01/unit-1/talk-1-intro");
  await expect(page.getByText("1 of 1")).toBeVisible();
  // A canvas pdf.js has painted is wider than zero; one it never reached is not there at all.
  await expect.poll(() => page.locator("canvas").first().evaluate((canvas: HTMLCanvasElement) => canvas.width)).toBeGreaterThan(0);

  await page.goto("/talk/localhost:4173%2Fdemo-course/unit-1/talk-2");
  await expect(page.getByText("1 of 3")).toBeVisible();
  await expect(page.getByText("Where composites can sit.")).toBeVisible();
});

test("a unit's breadcrumb opens the page that holds it", async ({ page }) => {
  await page.goto("/lab/localhost:4173/topic-01/unit-1/book-a");
  await page.getByRole("navigation", { name: "Breadcrumbs" }).getByRole("link", { name: "Main Lesson" }).click();
  await expect(page).toHaveURL("/topic/localhost:4173/topic-01");
  await expect(page.getByTestId("unit-panel").first()).toContainText("Main Lesson");
  await expect(page.getByTestId("card").filter({ hasText: "Lab-01" })).toBeVisible();
});

test("the lab's styles reach the page", async ({ page }) => {
  await page.goto("/lab/localhost:4173/topic-01/unit-1/book-a");
  const next = page.getByRole("link", { name: /Next/ });
  await expect(next).toBeVisible();
  // Computed style, as on rung 4: the primary button is filled, the reading panel is bordered,
  // and the prose plugin set the heading larger than body text.
  expect(await next.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  const panel = await page.locator(".reading-panel").first().evaluate((el) => `${getComputedStyle(el).borderTopWidth} ${getComputedStyle(el).borderTopStyle}`);
  expect(panel).not.toBe("0px none");
  const [heading, body] = await page.locator("#lab-panel").evaluate((el) => [
    parseFloat(getComputedStyle(el.querySelector("h1, h2")!).fontSize),
    parseFloat(getComputedStyle(el.querySelector("p")!).fontSize)
  ]);
  expect(heading).toBeGreaterThan(body!);
});

test("Tailwind utilities used only inside the components are generated", async ({ page }) => {
  // The test above reads the hand-written Paper styles, which load whatever app.css's @source
  // says. This one reads a utility only the components use: a topic page's level-1 heading is
  // `sr-only`, there for screen readers and invisible. If the components folder dropped out of
  // @source, the class would generate nothing and the heading would sit on the page.
  await page.goto("/topic/localhost:4173/topic-01");
  const heading = page.getByRole("heading", { level: 1, name: "Simple Units" });
  await expect(heading).toBeAttached();
  expect(await heading.evaluate((el) => [getComputedStyle(el).position, getComputedStyle(el).width])).toEqual(["absolute", "1px"]);
});

test("a wall, opened by its URL, offers every talk in the course", async ({ page }) => {
  // Opened cold by its URL; from rung 6 the search page links to it too (tests/e2e/preferences.spec.ts).
  await page.goto("/wall/talk/localhost:4173%2Fdemo-course");
  await expect(page.getByTestId("card")).toHaveCount(3);
  await expect(page.getByTestId("card").filter({ hasText: "Lecture 3" })).toBeVisible();
});
