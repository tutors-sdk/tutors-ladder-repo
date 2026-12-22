/**
 * No secret in anything a browser loads. The built reader's client output is searched for the value of
 * every secret the signed-in server was started with, and for the names of the server's own variables.
 * The layer rules keep server modules out of the client before the build (tests/bdd/features/data.feature);
 * this looks at what the build produced.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { AUTH_SECRET, GITHUB_CLIENT_SECRET } from "../../bdd/support/reader-oauth.mjs";

// The build the tests run against: the release's archive, unpacked, when `pnpm release:verify` names it.
const BUILD = process.env.TUTORS_E2E_ARTEFACT ? join(process.env.TUTORS_E2E_ARTEFACT, "build") : join(import.meta.dirname, "..", "..", "..", "src", "apps", "reader", "build");
const CLIENT = join(BUILD, "client");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

test("the client bundle holds no secret and names none of the server's variables", async ({ page }) => {
  const scripts = files(CLIENT).filter((file) => /\.(js|mjs|html|json)$/.test(file));
  expect(scripts.length).toBeGreaterThan(10);
  const found: string[] = [];
  for (const file of scripts) {
    const text = readFileSync(file, "utf8");
    for (const secret of [AUTH_SECRET, GITHUB_CLIENT_SECRET, "stand-in-service-key-for-the-persistence-stub", "service_role"]) if (text.includes(secret)) found.push(`${file}: ${secret}`);
    for (const name of ["PRIVATE_AUTH_SECRET", "PRIVATE_AUTH_GITHUB_SECRET", "PRIVATE_AUTH_GITHUB_ID", "PRIVATE_SUPABASE_SERVICE_ROLE_KEY", "PRIVATE_COURSE_HOSTS", "PRIVATE_TUTORS_ADMINS"])
      if (text.includes(name)) found.push(`${file}: ${name}`);
  }
  expect(found).toEqual([]);

  // And what the running server hands the browser: the page, and every script it loads.
  const loaded: string[] = [];
  page.on("response", async (response) => {
    if (/javascript|html|json/.test(response.headers()["content-type"] ?? "")) loaded.push(await response.text().catch(() => ""));
  });
  await page.goto("/");
  await expect(page.getByTestId("card").first()).toBeVisible();
  for (const text of loaded) for (const secret of [AUTH_SECRET, GITHUB_CLIENT_SECRET, "stand-in-service-key-for-the-persistence-stub"]) expect(text).not.toContain(secret);
});
