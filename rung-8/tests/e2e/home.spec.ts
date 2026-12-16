/**
 * The course home page, in a real browser, against the real build.
 *
 * Four tiers now test this rung, and it is worth being clear about what each one can and
 * cannot catch, because the temptation on every project is to write the same test four
 * times:
 *
 * | tier | runs | would catch |
 * |---|---|---|
 * | `tests/unit` | a function | the wrong answer |
 * | `tests/component` | one component in happy-dom | the wrong markup |
 * | `tests/bdd` | the app shell in happy-dom | the requirement unmet |
 * | `tests/e2e` | the shipped build in Chromium | **everything between the parts** |
 *
 * Only the last one runs `vite build`, serves the output over HTTP, fetches `tutors.json`
 * across the network, and applies the CSS. This rung adds a failure only it can see: a
 * Tailwind/Skeleton class that generates no CSS (a forgotten `@source`, a theme variable
 * nothing defines) is green in every other tier — the markup is right, the class names are
 * right, and the page is unstyled. So this tier asserts on computed style and on pictures
 * that actually loaded, not on markup.
 *
 * It is also the slowest thing in the repository by an order of magnitude, which is why
 * there are three tests here and not thirty. An end-to-end suite that re-tests what a
 * component test already proved buys nothing and is paid for on every commit.
 */
import { expect, test } from "./fixtures.ts";

test("the course home page loads and offers its top-level cards", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByTestId("title")).toHaveText("Minimal Course");
  // Three topics from rung 8, whose minimal course gained topic-03, "Live and dynamic".
  await expect(page.getByTestId("card")).toHaveCount(3);
  await expect(page.getByTestId("deck")).toContainText("Simple Units");
});

test("the card pictures really load from this origin", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("card").first()).toBeVisible();

  // An asset URL with the {{COURSEURL}} hole unfilled resolves — in a real browser — to a
  // host named after the first path segment, and loads nothing. Markup tests cannot see
  // that; a loaded image's naturalWidth can.
  await expect
    .poll(async () =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLImageElement>('[data-testid="deck"] img')).every((img) => img.naturalWidth > 0)
      )
    )
    .toBe(true);
});

test("Skeleton's styles actually reach the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("card").first()).toBeVisible();

  // Computed style, not class names: if the Tailwind/Skeleton pipeline emitted nothing,
  // the header background is transparent and the card has no border, and only a browser
  // applying real CSS can say so.
  const headerBackground = await page.locator("header").evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(headerBackground).not.toBe("rgba(0, 0, 0, 0)");

  const cardBorder = await page.getByTestId("card").first().evaluate((el) => {
    const style = getComputedStyle(el);
    return `${style.borderTopWidth} ${style.borderTopStyle}`;
  });
  expect(cardBorder).not.toBe("0px none");
});
