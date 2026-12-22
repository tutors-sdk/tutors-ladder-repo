/**
 * Test what you ship: the browser tests, run against the reader's archive.
 *
 *     pnpm release:pack       # first: writes release-artefacts/
 *     pnpm release:verify
 *
 * `pnpm test:e2e` builds the reader and drives Vite's preview of that build. That tests the
 * source, through a build that is not the one the release ships. This runs the same browser
 * tests against `release-artefacts/tutors-rung-05-reader-<version>.zip`, the archive the release
 * carries: it checks the archive against SHA256SUMS, then hands it to Playwright with
 * `TUTORS_E2E_ARTEFACT`, and playwright.config.ts serves it as plain files (serve.ts) instead of
 * building anything.
 *
 * Playwright needs a browser, which is a download, so this is a script of its own that the
 * release workflow runs after `release:pack`. It is not part of `release:check`, which needs no
 * network.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "./check.ts";
import { OUT, SUMS } from "./pack.ts";
import { readerArchiveName } from "./reader.ts";

/** The reader's archive in `out`, refused unless SHA256SUMS lists it with the hash it has. */
export function shippedReader(root: string = ROOT, out: string = OUT): string {
  const { name, version } = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const archive = readerArchiveName(name, version);
  const file = path.join(out, archive);
  if (!fs.existsSync(file) || !fs.existsSync(path.join(out, SUMS))) throw new Error(`${path.relative(root, file)} is not there; run pnpm release:pack first`);
  const listed = fs
    .readFileSync(path.join(out, SUMS), "utf8")
    .split("\n")
    .find((line) => line.endsWith(`  ${archive}`));
  const actual = createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  if (listed?.slice(0, 64) !== actual) throw new Error(`${archive} is not the archive SHA256SUMS lists; run pnpm release:pack again`);
  return file;
}

if (/[\\/]release[\\/]verify\.ts$/.test(process.argv[1] ?? "")) {
  try {
    const archive = shippedReader();
    process.stdout.write(`release:verify: the browser tests, against ${path.relative(ROOT, archive)}\n`);
    // One command string, not an argument list, so Windows finds pnpm.cmd without a shell warning.
    const run = spawnSync("pnpm exec playwright test", { cwd: ROOT, stdio: "inherit", shell: true, env: { ...process.env, TUTORS_E2E_ARTEFACT: archive } });
    process.exitCode = run.status ?? 1;
  } catch (error) {
    process.stderr.write(`release:verify: ${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}
