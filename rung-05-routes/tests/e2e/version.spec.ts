/**
 * The version, on the page a visitor sees.
 *
 * tools/release/reader.ts checks the built files: with server rendering off they are an empty
 * shell, and the page is made in the browser. This looks at the page as made: the release
 * version is shown once, inside the element marked `data-tutors-build="version"`, and nowhere
 * else in the document. Run against the archive by `pnpm release:verify`.
 */
import * as fs from "node:fs";
import { expect, test } from "./fixtures.ts";

const { version } = JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
const MARKED = '[data-tutors-build="version"]';

test("the page shows the release version once, in the element marked for it", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("title")).toHaveText("Minimal Course");
  await expect(page.locator(MARKED)).toHaveCount(1);
  await expect(page.locator(MARKED)).toHaveText(`Tutors v:${version}`);

  const outside = await page.evaluate((marked) => {
    const copy = document.documentElement.cloneNode(true) as HTMLElement;
    for (const element of copy.querySelectorAll(marked)) element.remove();
    return copy.outerHTML;
  }, MARKED);
  expect(outside).not.toMatch(new RegExp(`(?<![\\d.])${version.replaceAll(".", "\\.")}(?![\\d.])`));
});
