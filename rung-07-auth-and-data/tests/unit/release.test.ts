/**
 * The release scripts' parts: reading the changelog, the checks, the archive and the sums.
 *
 * `releaseProblems` is a pure function of what was read, so each refusal is tested by handing
 * it a release with one thing wrong, and nothing on disk is edited. The archive is read back
 * with a few lines of zip parsing below, so the test does not trust the writer to check itself.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { crc32, inflateRawSync } from "node:zlib";
import { sectionFor, versionsIn } from "../../tools/release/changelog.ts";
import { releaseProblems, rungOf, tagOf, type Release } from "../../tools/release/check.ts";
import { NOTES, releaseNotes, sha256sums, SUMS } from "../../tools/release/pack.ts";
import { zip } from "../../tools/release/zip.ts";

const CHANGELOG = `# Changelog

## [Unreleased]

## [1.1.0] - 2026-12-30

### Added

- A second command.

## [1.0.0] - 2026-12-22

- The first release.

[unreleased]: https://example.org/compare/rung-01-v1.1.0...HEAD
[1.1.0]: https://example.org/compare/rung-01-v1.0.0...rung-01-v1.1.0
`;

/** A release that passes every check; each test below breaks one thing. */
const good: Release = {
  name: "tutors-rung-1",
  version: "1.1.0",
  private: true,
  license: "MIT",
  changelog: CHANGELOG,
  licence: "MIT License\n\nCopyright (c) 2022 Tutors Open Source Project\n"
};

describe("reading CHANGELOG.md", () => {
  it("reads the Keep a Changelog heading, and stops at the next section", () => {
    expect(sectionFor(CHANGELOG, "1.1.0")).toBe("### Added\n\n- A second command.");
  });

  it("does not take the link definitions at the end into the last section", () => {
    expect(sectionFor(CHANGELOG, "1.0.0")).toBe("- The first release.");
  });

  it("reads the headings release-please writes, with and without a compare link", () => {
    const written = "## [2.0.0](https://example.org/compare/a...b) (2027-01-05)\n\n### ⚠ BREAKING CHANGES\n\n* gone\n\n## 1.9.0 (2027-01-01)\n\n* added\n";
    expect(versionsIn(written)).toEqual(["2.0.0", "1.9.0"]);
    expect(sectionFor(written, "2.0.0")).toBe("### ⚠ BREAKING CHANGES\n\n* gone");
    expect(sectionFor(written, "1.9.0")).toBe("* added");
  });

  it("does not count Unreleased as a version, and reads a file with CRLF line endings", () => {
    expect(versionsIn(CHANGELOG.replaceAll("\n", "\r\n"))).toEqual(["1.1.0", "1.0.0"]);
  });

  it("tells a missing section from an empty one", () => {
    expect(sectionFor(CHANGELOG, "9.9.9")).toBeUndefined();
    expect(sectionFor("## [Unreleased]\n\n## [1.0.0] - 2026-12-22\n\n", "1.0.0")).toBe("");
  });
});

describe("the release checks", () => {
  it("find nothing wrong with a sound release", () => {
    expect(releaseProblems(good)).toEqual([]);
  });

  it.each([
    ["a version that is not X.Y.Z", { version: "1.1" }, 'package.json\'s version "1.1" is not a release version X.Y.Z'],
    ["a pre-release", { version: "1.1.0-rc.1" }, 'package.json\'s version "1.1.0-rc.1" is not a release version X.Y.Z'],
    ["no CHANGELOG.md", { changelog: undefined }, "CHANGELOG.md is missing"],
    ["no LICENSE", { licence: undefined }, "LICENSE is missing"],
    ["a LICENSE that is not the one package.json names", { licence: "Apache License\n" }, "LICENSE is not the MIT licence that package.json names"],
    ["a package that could be published", { private: false }, 'package.json must say "private": true; a rung is released on GitHub, never to a registry']
  ])("refuse %s", (_, change, line) => {
    expect(releaseProblems({ ...good, ...change })).toContain(line);
  });

  it("refuse a version with no section of its own", () => {
    const problems = releaseProblems({ ...good, changelog: "## [Unreleased]\n\n- Something.\n" });
    expect(problems).toEqual(['CHANGELOG.md has no section for 1.1.0; move the Unreleased entries under "## [1.1.0] - <date>"']);
  });

  it("refuse a section with nothing in it", () => {
    expect(releaseProblems({ ...good, changelog: "## [Unreleased]\n\n## [1.1.0] - 2026-12-30\n\n## [1.0.0] - 2026-12-22\n\n- x\n" })).toEqual([
      "CHANGELOG.md's section for 1.1.0 is empty; say what the release holds"
    ]);
  });

  it("refuse a package.json that was not bumped to the changelog's newest version", () => {
    expect(releaseProblems({ ...good, version: "1.0.0" })).toEqual(["CHANGELOG.md's newest section is 1.1.0, but package.json says 1.0.0"]);
  });

  it("give one line for each thing wrong, not just the first", () => {
    expect(releaseProblems({ ...good, private: false, licence: undefined, changelog: undefined })).toHaveLength(3);
  });

  it("name the tag from the rung's number, in two digits", () => {
    expect(rungOf("tutors-rung-3")).toBe("03");
    expect(tagOf("tutors-rung-10", "1.2.3")).toBe("rung-10-v1.2.3");
    expect(() => rungOf("tutors")).toThrow('package.json\'s name is "tutors", not tutors-rung-<number>');
  });
});

/** The entries of a zip, read from its central directory, with each file's contents inflated and its CRC checked. */
function unzip(archive: Buffer): Record<string, string> {
  const end = archive.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = archive.readUInt16LE(end + 10);
  let at = archive.readUInt32LE(end + 16);
  const files: Record<string, string> = {};
  for (let i = 0; i < count; i++) {
    const crc = archive.readUInt32LE(at + 16);
    const size = archive.readUInt32LE(at + 20);
    const nameLength = archive.readUInt16LE(at + 28);
    const local = archive.readUInt32LE(at + 42);
    const name = archive.toString("utf8", at + 46, at + 46 + nameLength);
    const start = local + 30 + archive.readUInt16LE(local + 26) + archive.readUInt16LE(local + 28);
    const data = inflateRawSync(archive.subarray(start, start + size));
    expect(crc32(data), `${name}'s CRC`).toBe(crc);
    files[name] = data.toString("utf8");
    at += 46 + nameLength;
  }
  return files;
}

describe("the archive", () => {
  const files = [
    { name: "site/topic/index.html", data: Buffer.from("<h1>Topic</h1>") },
    { name: "site/index.html", data: Buffer.from("<h1>Course</h1>") }
  ];

  it("holds every file, in name order, as it was given", () => {
    const entries = unzip(zip(files));
    expect(Object.keys(entries)).toEqual(["site/index.html", "site/topic/index.html"]);
    expect(entries["site/topic/index.html"]).toBe("<h1>Topic</h1>");
  });

  it("is the same bytes whatever order the files are given in", () => {
    expect(zip(files).equals(zip([...files].reverse()))).toBe(true);
  });
});

describe("the release's notes and sums", () => {
  it("take the notes from the version's section, without its heading", () => {
    expect(releaseNotes(CHANGELOG, "1.0.0")).toBe("- The first release.\n");
  });

  it("refuse to write notes for a version the changelog does not describe", () => {
    expect(() => releaseNotes(CHANGELOG, "2.0.0")).toThrow("CHANGELOG.md has no notes for 2.0.0");
  });

  it("list every artefact as sha256sum does, sorted, and leave out the notes and the sums", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "release-sums-"));
    fs.writeFileSync(path.join(dir, "b.zip"), "b");
    fs.writeFileSync(path.join(dir, "a.json"), "a");
    fs.writeFileSync(path.join(dir, NOTES), "notes");
    fs.writeFileSync(path.join(dir, SUMS), "old");
    fs.mkdirSync(path.join(dir, "a-folder"));

    expect(sha256sums(dir)).toBe(
      "ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb  a.json\n" +
        "3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d  b.zip\n"
    );
  });
});
