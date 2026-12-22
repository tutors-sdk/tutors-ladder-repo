/**
 * The ladder's release scripts, tools/ladder/: what they refuse, and what they write.
 *
 * The rung as committed is checked too, so a version.txt or package.json that could not be released fails here.
 * Building the reader takes minutes and is left to `pnpm release:pack` itself.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { releaseProblems } from "../../tools/ladder/check.ts";
import { missingReports } from "../../tools/ladder/evidence.ts";
import { describedRelease, filesIn, packReader, requireGnuTar, rungManifest, sha256sums } from "../../tools/ladder/pack.ts";
import { readRelease, sectionFor, tagOf, versionsIn } from "../../tools/ladder/version.ts";

const ROOT = resolve(__dirname, "../..");
const release = (version: string | undefined, changelog: string | undefined) => ({ version, changelog, private: true });
const described = "# Changelog\n\n## 1.0.0 (2026-12-22)\n\n### Features\n\n* the release kit\n";

let dir = "";
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "ladder-release-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("the changelog", () => {
  it.each(["## [1.0.0] - 2026-12-22", "## 1.0.0 (2026-12-22)", "## [1.0.0](https://example.org/compare) (2026-12-22)"])("reads a section headed %s", (heading) => {
    const changelog = `# Changelog\n\n${heading}\n\n### Fixes\n\n* one\n\n## 0.9.0 (2026-12-01)\n\n* older\n`;
    expect(versionsIn(changelog)).toEqual(["1.0.0", "0.9.0"]);
    expect(sectionFor(changelog, "1.0.0")).toBe("### Fixes\n\n* one");
  });

  it("does not take one version for another that starts the same", () => {
    expect(sectionFor("## 1.0.01 (2026-12-22)\n\n* x\n## 1.0.10 (2026-12-22)\n\n* y\n", "1.0.1")).toBeUndefined();
  });

  it("reads the first section release-please writes above the bare heading, which it demotes", () => {
    // release-please's Changelog updater, given a file that holds only "# Changelog".
    expect(sectionFor("# Changelog\n\n## 1.0.0 (2026-12-22)\n\n\n### Features\n\n* a\n\n## Changelog\n", "1.0.0")).toBe("### Features\n\n* a");
  });
});

describe("release:check", () => {
  it("accepts a version its changelog describes", () => {
    expect(releaseProblems(release("1.0.0", described))).toEqual([]);
    expect(tagOf("1.0.0")).toBe("rung-10-v1.0.0");
  });

  it("names only the missing section before release-please has written one", () => {
    const problems = releaseProblems(release("1.0.0", "# Changelog\n"));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("LADDER-CHANGELOG.md has no section for 1.0.0");
  });

  it.each(["1.0", "v1.0.0", "01.0.0", "1.0.0-rc.1", ""])("refuses the version %j", (version) => {
    expect(releaseProblems(release(version, described))).toEqual([`version.txt says "${version}", which is not a release version X.Y.Z`]);
  });

  it("refuses an empty section, and a version older than the newest section", () => {
    expect(releaseProblems(release("1.0.0", "## 1.0.0 (2026-12-22)\n"))[0]).toContain("is empty");
    expect(releaseProblems(release("1.0.0", `## 1.1.0 (2026-12-23)\n\n* new\n\n${described}`))[0]).toContain("newest section is 1.1.0");
  });

  it("refuses missing files and a package that could be published", () => {
    expect(releaseProblems(release(undefined, undefined))).toEqual(["version.txt is missing", "LADDER-CHANGELOG.md is missing"]);
    expect(releaseProblems({ ...release("1.0.0", described), private: false })[0]).toContain('"private": true');
  });

  it("finds nothing wrong with this rung but, between releases, the section to come", () => {
    expect(releaseProblems(readRelease(ROOT)).filter((problem) => !problem.includes("has no section for"))).toEqual([]);
  });
});

describe("release:pack", () => {
  it("refuses a version the changelog does not describe", () => {
    expect(() => describedRelease(release("1.0.0", "# Changelog\n"))).toThrow("LADDER-CHANGELOG.md has no notes for 1.0.0");
    expect(() => describedRelease(release("1.0", described))).toThrow("version.txt does not hold a release version");
    expect(describedRelease(release("1.0.0", described)).notes).toBe("### Features\n\n* the release kit\n");
  });

  it("refuses without the reports the evidence is gathered from", () => {
    expect(() => missingReports(dir, true)).toThrow("run pnpm check first");
    mkdirSync(join(dir, "coverage"));
    writeFileSync(join(dir, "coverage/coverage-summary.json"), "{}");
    expect(() => missingReports(dir, false)).toThrow("run pnpm check:deep first");
    expect(missingReports(dir, true)).toEqual(["reports/mutation/mutation.json"]);
  });

  it("refuses a tar that cannot make the same bytes twice", () => {
    expect(() => requireGnuTar("darwin", "bsdtar 3.5.3 - libarchive 3.7.4")).toThrow("needs GNU tar");
    expect(() => requireGnuTar("win32", "tar (GNU tar) 1.35")).toThrow("needs GNU tar");
    expect(() => requireGnuTar("linux", "tar (GNU tar) 1.35")).not.toThrow();
  });

  it("refuses a reader built at another product version", () => {
    writeFileSync(join(dir, "200.html"), "<!doctype html>");
    writeFileSync(join(dir, "version.json"), JSON.stringify({ version: "17.0.0" }));
    expect(() => packReader(dir, "18.1.0", "1.0.0", dir)).toThrow("is version 17.0.0, not 18.1.0");
  });

  it("sums every artefact but the notes, sorted, and lists them in a manifest that keeps both versions", () => {
    const out = join(dir, "out");
    const build = join(dir, "build");
    mkdirSync(join(build, "_app"), { recursive: true });
    mkdirSync(out);
    writeFileSync(join(build, "200.html"), "page");
    writeFileSync(join(build, "_app/a.js"), "a");
    for (const name of ["b.json", "a.tar.gz", "release-notes.md", "SHA256SUMS"]) writeFileSync(join(out, name), name);
    const hash = (text: string) => createHash("sha256").update(text).digest("hex");
    expect(sha256sums(out)).toBe(`${hash("a.tar.gz")}  a.tar.gz\n${hash("b.json")}  b.json\n`);

    const manifest = rungManifest(out, build, "1.0.0", "18.1.0", "abc");
    expect(manifest).toMatchObject({ rung: 10, version: "1.0.0", tutors: "18.1.0", tag: "rung-10-v1.0.0", commit: "abc", prerelease: false });
    expect(manifest.parts.map((part) => part.asset)).toEqual(["a.tar.gz", "b.json"]);
    expect(manifest.readerFiles).toEqual([
      { path: "200.html", bytes: 4, sha256: hash("page") },
      { path: "_app/a.js", bytes: 1, sha256: hash("a") }
    ]);
    expect(filesIn(build)).toEqual(manifest.readerFiles);
  });
});

describe("the rung's files", () => {
  it("keeps the product's version and changelog apart from the rung's", () => {
    const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
    const reader = JSON.parse(readFileSync(join(ROOT, "src/apps/reader/package.json"), "utf8"));
    expect(version).toBe(reader.version);
    expect(readRelease(ROOT).version).not.toBe(version);
  });
});

it("release:check, run as a program, fails or passes with its reasons on the right stream", () => {
  const run = spawnSync(process.execPath, [join(ROOT, "node_modules/tsx/dist/cli.mjs"), join(ROOT, "tools/ladder/check.ts")], { encoding: "utf8" });
  const problems = releaseProblems(readRelease(ROOT));
  expect(run.status).toBe(problems.length === 0 ? 0 : 1);
  expect(run.stderr).toBe(problems.map((problem) => `release:check: ${problem}\n`).join(""));
}, 60_000);
