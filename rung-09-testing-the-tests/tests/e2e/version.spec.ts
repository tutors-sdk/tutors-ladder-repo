/**
 * The version, on the page a visitor sees.
 *
 * tools/release/reader.ts checks the built files: with server rendering off they are an empty
 * shell, and the page is made in the browser. This looks at the page as made: the release
 * version is shown once, inside the element marked `data-tutors-build="version"`, and nowhere
 * else in the document. Run against the archive by `pnpm release:verify`.
 *
 * From rung 7 the reader has a server, and its build knows the commit and the date it was made
 * from. GET /version answers them, with the version, and nothing else the server sends does: the
 * mono-repo's `checks/build-identity.ts`, trimmed to the home page, what it loads, and the headers.
 *
 * From rung 8 Tutors Live is released with the reader, at the same version, and answers the same
 * way: the version in its footer's marked element, and GET /version on its own port (4175, which
 * playwright.config.ts starts for every project).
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

test("GET /version answers the release version, the commit and the build date, and nothing else does", async ({ page, request }) => {
  const answer = await request.get("/version");
  expect(answer.status()).toBe(200);
  const identity = await answer.json();
  expect(identity).toEqual({ app: "tutors-reader", version, revision: expect.any(String), built: expect.any(String), clock: "system" });

  // A build made without GIT_SHA and SOURCE_DATE_EPOCH answers "unknown", which is in plenty of files by chance.
  const identifying = [identity.revision, identity.built].filter((value: string) => value.length >= 8 && value !== "unknown");
  const sent: string[] = [];
  page.on("response", async (response) => {
    sent.push(`${response.url()} ${JSON.stringify(response.headers())}`);
    sent.push(await response.text().catch(() => ""));
  });
  await page.goto("/");
  await expect(page.getByTestId("title")).toHaveText("Minimal Course");
  for (const value of identifying) expect(sent.filter((text) => text.includes(value))).toEqual([]);
});

const LIVE = "http://localhost:4175";

test("Tutors Live shows the same release version once, and GET /version on Live answers it with Live's name", async ({ page, request }) => {
  const answer = await request.get(`${LIVE}/version`);
  expect(answer.status()).toBe(200);
  const identity = await answer.json();
  expect(identity).toEqual({ app: "tutors-live", version, revision: expect.any(String), built: expect.any(String), clock: "system" });

  const identifying = [identity.revision, identity.built].filter((value: string) => value.length >= 8 && value !== "unknown");
  const sent: string[] = [];
  page.on("response", async (response) => {
    sent.push(`${response.url()} ${JSON.stringify(response.headers())}`);
    sent.push(await response.text().catch(() => ""));
  });
  await page.goto(`${LIVE}/`);
  await expect(page.locator(MARKED)).toHaveCount(1);
  await expect(page.locator(MARKED)).toHaveText(`Tutors v:${version}`);
  for (const value of identifying) expect(sent.filter((text) => text.includes(value))).toEqual([]);
});
