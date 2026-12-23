/**
 * What a release of this rung is required to be, and the proof.
 *
 * Written the way `website.test.ts` writes its requirements: each title is one sentence with
 * one "shall", and the number is a permanent id. These start at 0064 because the ladder's
 * requirements are numbered in one sequence across the rungs, and rungs 4 to 8 had used up to
 * 0063 when releasing arrived. See docs/the-release.md.
 */
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { readRelease, releaseProblems, ROOT } from "../../tools/release/check.ts";
import { contractProblems, GOLDEN_FILE, SCHEMA_FILE } from "../../tools/release/contract.ts";
import { packArtefacts, siteArchiveName, SUMS } from "../../tools/release/pack.ts";
import { record } from "../../tools/release/record.ts";

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const tutors = (...args: string[]) => spawnSync(process.execPath, [path.join(ROOT, "src", "apps", "cli", "main.ts"), ...args], { encoding: "utf8" });

/** Why: the version a person reports in a bug is only useful if it is the version that was released. */
describe("0064: When asked for its version, tutors shall print the version in the rung's package.json and exit zero.", () => {
  it.each(["--version", "-V", "version"])("answers %s with the root package.json's version", (flag) => {
    const run = tutors(flag);
    expect(run.status).toBe(0);
    expect(run.stdout).toBe(`tutors ${manifest.version}\n`);
  });

  it("lists --version in its usage", () => {
    expect(tutors("--help").stdout).toContain("--version");
  });
});

/**
 * A rung's root with just what a release reads. The real files are not used: whether this rung
 * is ready to release is `pnpm release:check`'s question, not `pnpm check`'s.
 */
function rungWith(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "release-rung-"));
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(root, name), text);
  return root;
}

const sound = {
  "package.json": JSON.stringify({ name: "tutors-rung-1", version: "1.0.0", private: true, license: "MIT" }),
  "CHANGELOG.md": "# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-12-22\n\n- The first release.\n",
  LICENSE: "MIT License\n"
};

/** Why: a release that is refused should say every reason at once, not one per attempt. */
describe("0065: When a release is checked, tutors shall name every reason the rung cannot be released as the version in its package.json.", () => {
  it("finds nothing wrong with a rung whose version, changelog, licence and privacy agree", () => {
    expect(releaseProblems(readRelease(rungWith(sound)))).toEqual([]);
  });

  it("names each thing wrong on a line of its own", () => {
    const root = rungWith({
      "package.json": JSON.stringify({ name: "tutors-rung-1", version: "1.1.0", private: false, license: "MIT" }),
      "CHANGELOG.md": sound["CHANGELOG.md"]
    });
    expect(releaseProblems(readRelease(root))).toEqual([
      'CHANGELOG.md has no section for 1.1.0; move the Unreleased entries under "## [1.1.0] - <date>"',
      "CHANGELOG.md's newest section is 1.0.0, but package.json says 1.1.0",
      "LICENSE is missing",
      'package.json must say "private": true; a rung is released on GitHub, never to a registry'
    ]);
  });
});

/** Why: a checksum only proves something if anyone can build the same commit and get the same bytes. */
describe("0066: When a release is packed, tutors shall write the same artefacts and the same SHA256SUMS from the same commit.", () => {
  it("packs twice to the same sums, listing the site's archive", () => {
    const [first, second] = [1, 2].map(() => {
      const out = fs.mkdtempSync(path.join(os.tmpdir(), "release-pack-"));
      packArtefacts(ROOT, out, manifest.name, manifest.version);
      return fs.readFileSync(path.join(out, SUMS), "utf8");
    });

    expect(first).toBe(second);
    expect(first.split("\n").filter(Boolean).map((line) => line.slice(66))).toEqual(["tutors-json.schema.json", siteArchiveName(manifest.name, manifest.version)]);
  }, 120_000);
});

/** A rung at `version` holding a copy of this rung's contract, and the record of a release of it at 1.0.0. */
function releasedAt(version: string): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "release-bump-"));
  for (const file of [SCHEMA_FILE, GOLDEN_FILE]) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), path.join(root, file));
  }
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "tutors-rung-2", version: "1.0.0" }));
  record(root);
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "tutors-rung-2", version }));
  return root;
}

/** Why: a reader of tutors.json trusts the version number to say whether it can still read the file. */
describe("0067: When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the contract since the last release.", () => {
  it("refuses a patch that stops writing a field the last release wrote", () => {
    const root = releasedAt("1.0.1");
    const golden = JSON.parse(fs.readFileSync(path.join(root, GOLDEN_FILE), "utf8"));
    delete golden.properties.credits;
    fs.writeFileSync(path.join(root, GOLDEN_FILE), JSON.stringify(golden));

    expect(contractProblems(root, "1.0.1")).toEqual(["tutors.json /properties/credits is no longer written: needs a major release, but 1.0.0 → 1.0.1 is a patch"]);
  });

  it("allows a minor release that adds an optional field", () => {
    const root = releasedAt("1.1.0");
    const schema = JSON.parse(fs.readFileSync(path.join(root, SCHEMA_FILE), "utf8"));
    schema.$defs.course.properties.licence = { type: "string" };
    fs.writeFileSync(path.join(root, SCHEMA_FILE), JSON.stringify(schema));

    expect(contractProblems(root, "1.0.1")).toEqual(["schema /$defs/course/properties/licence added: needs a minor release, but 1.0.0 → 1.0.1 is a patch"]);
    expect(contractProblems(root, "1.1.0")).toEqual([]);
  });

  it("compares nothing before the first release", () => {
    expect(contractProblems(path.join(os.tmpdir(), "no-such-rung"), "1.0.0")).toEqual([]);
  });
});
