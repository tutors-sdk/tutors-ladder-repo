/**
 * Rung 8's thread in real browsers, against the built reader with sign-in on and the built Tutors Live
 * beside it (http://localhost:4175), both talking to the persistence stub.
 *
 * The stub is not a Realtime broker (tests/e2e-stack/fixtures/persistence/stub.mjs): its database
 * functions answer nothing, so Tutors Live's watcher report reads as failed and Live reads stored
 * activity instead, as it does in production when the day's budget is spent. What these journeys
 * prove is the stored path end to end: the reader's server storing a student's learning object, the
 * reader's online list and both Live pages reading it back. Arrival over Realtime, and leaving after
 * five minutes, are proved through the in-memory adapter (tests/bdd/features/presence.feature). Two
 * browsers seeing each other over Realtime need a Supabase project (docs/the-ports.md).
 *
 * The whiteboard's iframe pages are stood in for (tests/e2e/excalidraw-stand-in.ts), because the real
 * ones load Excalidraw from a CDN; what is real is the reader's page, its server and the stored scene.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { githubCallback } from "../../bdd/support/reader-oauth.mjs";
import { frameScene, standInExcalidraw, whiteboardFrame } from "../excalidraw-stand-in.ts";
import { expect, test } from "../fixtures.ts";

const READER = "http://localhost:4174";
const LIVE = "http://localhost:4175";
const COURSE = "localhost:4174";
const STUB = "http://localhost:5174";

const violations = async (page: Page, exclude?: string) => {
  const builder = new AxeBuilder({ page });
  if (exclude) builder.exclude(exclude);
  return (await builder.analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};

/** A browser of its own for `login`, signed in through the reader's sign-in page. */
async function signedIn(browser: Browser, login: string): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const context = await browser.newContext();
  const errors: string[] = [];
  await context.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.fulfill({ status: 200, body: "" }));
  await context.route(/^https:\/\/github\.com\/login\/oauth\/authorize/, (route) =>
    route.fulfill({ status: 302, headers: { location: githubCallback(route.request().url(), login).href } })
  );
  await standInExcalidraw(context);
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${READER}/auth`);
  await page.getByRole("button", { name: "Sign in with GitHub" }).click();
  await expect(page.getByRole("button", { name: "Profile menu" })).toBeVisible();
  return { context, page, errors };
}

/**
 * Tutors Live reads a course's tutors.json from the course's own site. Courses are published to
 * Netlify, which serves them to any origin; the built reader serving the test course does not, so
 * Live's browser is given the header Netlify would send.
 */
async function liveBrowser(browser: Browser): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const context = await browser.newContext();
  await context.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.fulfill({ status: 200, body: "" }));
  await context.route(`${READER}/tutors.json`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), "access-control-allow-origin": "*" } });
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return { context, page, errors };
}

async function reset(page: Page) {
  expect((await page.request.post(`${STUB}/_harness/reset`)).ok()).toBe(true);
}

test.describe.configure({ mode: "serial" });

test("a student opens a page, and the lecturer's online list and Tutors Live both show them", async ({ browser, page: anonymous }) => {
  await reset(anonymous);
  const student = await signedIn(browser, "student");
  await student.page.goto(`${READER}/topic/${COURSE}/topic-03`);
  await expect(student.page.getByTestId("card").filter({ hasText: "Check your understanding" })).toBeVisible();
  // The reader's server has stored the page the student is on as their latest learning object.
  await expect
    .poll(async () => JSON.stringify(await (await student.page.request.get(`${STUB}/rest/v1/tutors-connect-latest?student_id=eq.student`)).json()))
    .toContain('"title":"Live and dynamic"');

  // The lecturer, in another browser, opens the course: the online list shows the student.
  const lecturer = await signedIn(browser, "lecturer");
  await lecturer.page.goto(`${READER}/course/${COURSE}`);
  const navigation = lecturer.page.getByRole("complementary", { name: "Course navigation" });
  const online = navigation.locator('[data-tour="online"]');
  await expect(online).toContainText("2");
  // The course navigation's way to Tutors Live, for a reader who shares presence.
  await expect(navigation.getByRole("link", { name: /Live now/ })).toHaveAttribute("href", `${LIVE}/${COURSE}`);

  await online.click();
  const list = lecturer.page.getByRole("dialog", { name: /Online/ });
  await expect(list.getByRole("link", { name: "Student" })).toBeVisible();
  await expect(list).toContainText("Live and dynamic");

  // Tutors Live: the course and the student on the landing page, and the course's own page.
  const live = await liveBrowser(browser);
  await live.page.goto(`${LIVE}/`);
  await expect(live.page.getByRole("heading", { level: 1, name: "Tutors Live" })).toBeVisible();
  await expect(live.page.getByRole("tab", { name: /Courses \(1\)/ })).toBeVisible();
  await expect(live.page.getByRole("tab", { name: /Students \(2\)/ })).toBeVisible();
  await live.page.getByRole("tab", { name: /Students/ }).click();
  await expect(live.page.getByRole("link", { name: "Student" })).toBeVisible();
  // The Groups tab heads each course with a link to its own page in Live, "Live stream".
  await live.page.getByRole("tab", { name: /Groups/ }).click();
  await live.page.getByRole("link", { name: "Live stream" }).click();
  await expect(live.page).toHaveURL(`${LIVE}/${COURSE}`);
  await expect(live.page.getByRole("heading", { level: 1, name: "Minimal Course" })).toBeVisible();
  const onlineNow = live.page.locator("section", { has: live.page.getByRole("heading", { name: "Online now" }) });
  await expect(onlineNow.getByRole("link", { name: "Student" })).toBeVisible();

  // Tutors Live never imports the reader: the page it loaded came from its own server.
  const scripts = await live.page.evaluate(() => performance.getEntriesByType("resource").map((entry) => entry.name).filter((name) => name.endsWith(".js")));
  expect(scripts.every((name) => name.startsWith(LIVE))).toBe(true);

  for (const who of [student, lecturer, live]) expect(who.errors, "a page logged errors").toEqual([]);
  await Promise.all([student.context.close(), lecturer.context.close(), live.context.close()]);
});

test("a student who turns sharing off is not reported", async ({ browser, page: anonymous }) => {
  await reset(anonymous);
  const student = await signedIn(browser, "student");
  await student.page.getByRole("button", { name: "Profile menu" }).click();
  const share = student.page.getByRole("dialog", { name: "Profile menu" }).getByRole("button", { name: /Share Presence/ });
  await expect(share).toContainText("On");
  await share.click();
  await expect(share).toContainText("Off");
  await student.page.keyboard.press("Escape");
  await reset(anonymous);
  await student.page.goto(`${READER}/topic/${COURSE}/topic-02`);
  await expect(student.page.getByTestId("card").first()).toBeVisible();
  await student.page.waitForTimeout(1000);
  const writes = (await (await student.page.request.get(`${STUB}/_harness/writes`)).json()) as { table: string }[];
  expect(writes.map((write) => write.table)).not.toContain("tutors-connect-latest");
  expect(writes.map((write) => write.table)).not.toContain("realtime_claim_live_publish");
  expect(student.errors).toEqual([]);
  await student.context.close();
});

test("a whiteboard saved by a student opens again as saved", async ({ browser, page: anonymous }) => {
  await reset(anonymous);
  const student = await signedIn(browser, "student");
  const page = student.page;
  await page.goto(`${READER}/whiteboard/${COURSE}/topic-03/whiteboard-1`);
  await expect.poll(() => frameScene(page)).toBe("rectangle,rectangle,arrow");
  await page.getByRole("button", { name: "Edit" }).click();
  await expect.poll(() => frameScene(page)).toContain("rectangle:");
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/whiteboard") && response.request().method() === "PUT");
  await whiteboardFrame(page)!.evaluate(() => (window as unknown as { draw: (e: unknown[]) => void }).draw([{ id: "mine", type: "ellipse", x: 1, y: 2, width: 3, height: 4 }]));
  expect((await saved).status()).toBe(204);
  await expect(page.getByRole("status").filter({ hasText: "Drawing changes saved" })).toBeVisible();

  await page.reload();
  await expect.poll(() => frameScene(page)).toBe("rectangle,rectangle,arrow");
  await page.getByRole("button", { name: "Edit" }).click();
  await expect.poll(() => frameScene(page)).toBe("ellipse:mine");
  expect(student.errors).toEqual([]);
  await student.context.close();
});

test.describe("accessibility", () => {
  const looks = [
    { name: "light", theme: "tutors", mode: "light" },
    { name: "dark", theme: "tutors", mode: "dark" },
    { name: "high contrast", theme: "high-contrast", mode: "light" }
  ];
  for (const look of looks) {
    test(`axe finds no violation on Tutors Live's pages or the online list in ${look.name}`, async ({ browser, page: anonymous }) => {
      await reset(anonymous);
      const student = await signedIn(browser, "student");
      await student.page.addInitScript(([theme, mode]) => Object.assign(localStorage, { theme, modeCurrent: mode }), [look.theme, look.mode]);
      await student.page.goto(`${READER}/course/${COURSE}`);
      await expect(student.page.locator("html")).toHaveAttribute("data-theme", look.theme);
      await student.page.getByRole("complementary", { name: "Course navigation" }).locator('[data-tour="online"]').click();
      await expect(student.page.getByRole("dialog", { name: /Online/ }).getByRole("link", { name: "Student" })).toBeVisible();
      await student.page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
      expect(await violations(student.page)).toEqual([]);

      const live = await liveBrowser(browser);
      await live.page.addInitScript(([theme, mode]) => Object.assign(localStorage, { theme, modeCurrent: mode }), [look.theme, look.mode]);
      const pages: [string, () => ReturnType<Page["getByRole"]>][] = [
        [`${LIVE}/`, () => live.page.getByRole("tab", { name: /Courses \(1\)/ })],
        [`${LIVE}/${COURSE}`, () => live.page.getByRole("link", { name: "Student" }).first()]
      ];
      for (const [url, ready] of pages) {
        await live.page.goto(url);
        await expect(live.page.locator("html")).toHaveAttribute("data-theme", look.theme);
        await expect(ready()).toBeVisible();
        expect(await violations(live.page), url).toEqual([]);
      }
      expect(live.errors).toEqual([]);
      await Promise.all([student.context.close(), live.context.close()]);
    });
  }
});
