/**
 * Rung 7's thread, in two real browsers against the built server: a lecturer signs in, locks a topic,
 * and a student, in a second browser of their own, no longer sees it; the lecturer unlocks it, and the
 * student sees it again; both sign out.
 *
 * The server is the built reader with sign-in on (`node tools/dev-signed-in.ts --built`), the stand-in
 * GitHub answering its calls to github.com, and the persistence stub as its database. The one thing a
 * browser does with GitHub, visiting its sign-in page, is answered here: GitHub's page would send the
 * browser back to the reader's callback with a code, and the stand-in's code is the account's login.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { githubCallback } from "../../bdd/support/reader-oauth.mjs";
import { expect, test } from "../fixtures.ts";

const navigation = (page: Page) => page.getByRole("complementary", { name: "Course navigation" });
const settled = (page: Page) => page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
const violations = async (page: Page, include?: string) => {
  const builder = new AxeBuilder({ page });
  if (include) builder.include(include);
  return (await builder.analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
};

/** A browser of its own for `login`, signed in through the reader's sign-in page. */
async function signedIn(browser: Browser, login: string): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const context = await browser.newContext();
  const errors: string[] = [];
  // Offline, as every browser test is (fixtures.ts), except for GitHub's sign-in page, answered as GitHub would.
  await context.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.fulfill({ status: 200, body: "" }));
  await context.route(/^https:\/\/github\.com\/login\/oauth\/authorize/, (route) =>
    route.fulfill({ status: 302, headers: { location: githubCallback(route.request().url(), login).href } })
  );
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/auth");
  await page.getByRole("button", { name: "Sign in with GitHub" }).click();
  await expect(page.getByRole("button", { name: "Profile menu" })).toBeVisible();
  return { context, page, errors };
}

/** What the database was asked to write to the locks table since the last reset. */
async function lockWrites(page: Page): Promise<unknown[]> {
  const writes = (await (await page.request.get("http://localhost:5174/_harness/writes")).json()) as { table: string }[];
  return writes.filter((write) => write.table === "tutors_content_locks");
}

async function reset(page: Page) {
  // The stub keeps locks between tests; each journey starts with none.
  const response = await page.request.post("http://localhost:5174/_harness/reset");
  expect(response.ok()).toBe(true);
}

test.describe.configure({ mode: "serial" });

test("a lecturer locks a topic, a student stops seeing it, and both sign out", async ({ browser, page: anonymous }) => {
  await reset(anonymous);
  const lecturer = await signedIn(browser, "lecturer");
  const student = await signedIn(browser, "student");

  // Both see the topic to begin with.
  for (const { page } of [lecturer, student]) {
    await page.goto("/");
    await expect(page.getByTestId("card").filter({ hasText: "Simple Units" })).toBeVisible();
  }
  await expect(navigation(student.page).locator('[data-tour="educator-control"]')).toHaveCount(0);

  // The lecturer locks it from Educator Control.
  await navigation(lecturer.page).locator('[data-tour="educator-control"]').click();
  const lock = lecturer.page.getByRole("checkbox", { name: "Lock Simple Units" });
  await expect(lock).toBeVisible();
  await settled(lecturer.page);
  expect(await violations(lecturer.page, "[role=dialog]")).toEqual([]);
  const saved = lecturer.page.waitForResponse((r) => r.url().includes("/locks") && r.request().method() === "PUT");
  // The switch is a label around a visually hidden checkbox: a person clicks the label.
  await lecturer.page.locator("label", { has: lock }).click();
  expect((await saved).status()).toBe(200);
  await expect(lock).toBeChecked();
  await lecturer.page.keyboard.press("Escape");

  // The lecturer still sees it, greyed, with Unlock.
  const greyed = lecturer.page.getByTestId("card").filter({ hasText: "Simple Units" });
  await expect(greyed).toHaveAttribute("data-locked", "true");
  await expect(greyed.getByRole("button", { name: "Unlock Simple Units" })).toBeVisible();
  // The greyed card, its badge and the signed-in header, as axe reads them. Rung 8: not after waiting for
  // the network to fall idle, which it never does in Playwright's eyes once a page has reported presence:
  // the report to Tutors Live is a `keepalive` fetch (as upstream, so it outlives a page being left), and
  // Chromium never tells Playwright such a request has finished. The card's state above is what axe needs.
  await expect(greyed.getByRole("button", { name: "Unlock Simple Units" })).toBeEnabled();
  await settled(lecturer.page);
  expect(await violations(lecturer.page)).toEqual([]);

  // The student, in their own browser, no longer does; and a page inside it sends them back to the course.
  await student.page.reload();
  await expect(student.page.getByTestId("card").filter({ hasText: "Icons instead of images" })).toBeVisible();
  await expect(student.page.getByTestId("card").filter({ hasText: "Simple Units" })).toHaveCount(0);
  const topicHref = await greyed.locator("a.resource-link").getAttribute("href");
  expect(topicHref).toMatch(/^\/topic\//);
  await student.page.goto(topicHref!);
  await expect(student.page).not.toHaveURL(new RegExp(`${topicHref!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
  await expect(student.page.getByTestId("card").filter({ hasText: "Simple Units" })).toHaveCount(0);

  // The lecturer unlocks it from the card; the student sees it again.
  const unlocked = lecturer.page.waitForResponse((r) => r.url().includes("/locks") && r.request().method() === "PUT");
  await greyed.getByRole("button", { name: "Unlock Simple Units" }).click();
  expect((await unlocked).status()).toBe(200);
  await expect(greyed).not.toHaveAttribute("data-locked", "true");
  await student.page.goto("/");
  await expect(student.page.getByTestId("card").filter({ hasText: "Simple Units" })).toBeVisible();

  // Both sign out, and are nobody to the server afterwards.
  for (const { page } of [lecturer, student]) {
    await page.getByRole("button", { name: "Profile menu" }).click();
    await page.getByRole("dialog", { name: "Profile menu" }).getByRole("button", { name: "Disconnect" }).click();
    await expect(page.getByRole("button", { name: "Profile menu" })).toHaveCount(0);
    expect(await (await page.request.get("/actor")).json()).toMatchObject({ actor: null });
  }

  expect(lecturer.errors, "the lecturer's page logged errors").toEqual([]);
  expect(student.errors, "the student's page logged errors").toEqual([]);
  await lecturer.context.close();
  await student.context.close();
});

test("a student's browser cannot lock, whatever it sends", async ({ browser, page: anonymous }) => {
  await reset(anonymous);
  const student = await signedIn(browser, "student");
  await student.page.goto("/");
  const courseId = await student.page.evaluate(() => location.host);
  const answer = await student.page.evaluate(
    async (id) => (await fetch(`/api/courses/${encodeURIComponent(id)}/locks`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ loRoute: `/topic/${id}/topic-01`, locked: true, locked_by: "lecturer" }) })).status,
    courseId
  );
  expect(answer).toBe(403);
  expect(await lockWrites(anonymous)).toEqual([]);
  await student.context.close();
});

test("a page on another site cannot post to the reader with the lecturer's cookie", async ({ browser, page: anonymous }) => {
  await reset(anonymous);
  const lecturer = await signedIn(browser, "lecturer");
  // A form on another origin, posting to the lock route: the browser sends the cookie, SvelteKit refuses it.
  const evil = await lecturer.context.newPage();
  await lecturer.context.route("http://evil.localhost.test/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><form method="post" action="http://localhost:4174/api/courses/localhost%3A4174/locks" enctype="text/plain"><input name='{"loRoute":"/topic/localhost:4174/topic-01","locked":true,"x":"' value='"}'></form><script>document.forms[0].submit()</script>`
    })
  );
  const refused = evil.waitForResponse((r) => r.url().includes("/locks"));
  await evil.goto("http://evil.localhost.test/");
  expect((await refused).status()).toBe(403);
  expect(await lockWrites(anonymous)).toEqual([]);
  await lecturer.context.close();
});

test("the sign-in page has no axe violation", async ({ page }) => {
  await page.goto("/auth");
  await expect(page.getByRole("button", { name: "Sign in with GitHub" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(await violations(page)).toEqual([]);
});
