/**
 * Test what you ship: reading the archive back, and what the test server answers.
 *
 * The packed archive itself is unpacked and served by Rule 0072 in
 * tests/bdd/features/developer/release.feature; these are the parts, on made-up files.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { FALLBACK, fileFor } from "../../tools/release/serve.ts";
import { unzip, zip } from "../../tools/release/zip.ts";

describe("reading an archive back", () => {
  const files = [
    { name: "reader/200.html", data: Buffer.from("<html></html>") },
    { name: "reader/_app/a.js", data: Buffer.from("export {};") }
  ];

  it("gives back every file zip was given, in name order", () => {
    expect(unzip(zip(files))).toEqual(files);
  });

  it("refuses a damaged file", () => {
    const archive = zip(files);
    archive[archive.indexOf("reader/200.html") + "reader/200.html".length + 2]! ^= 0xff;
    expect(() => unzip(archive)).toThrow(/is damaged|invalid/);
  });

  it("refuses something that is not a zip", () => {
    expect(() => unzip(Buffer.from("not a zip"))).toThrow("not a zip archive");
  });
});

describe("what the test server answers", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "release-serve-"));
  fs.writeFileSync(path.join(root, FALLBACK), "shell");
  fs.writeFileSync(path.join(root, "tutors.json"), "{}");
  fs.mkdirSync(path.join(root, "demo-course"));
  fs.writeFileSync(path.join(root, "demo-course", "index.html"), "demo");

  it.each([
    ["a file, with the file", "/tutors.json", "tutors.json"],
    ["a file, whatever its query", "/tutors.json?x=1", "tutors.json"],
    ["a folder with an index.html, with that", "/demo-course", path.join("demo-course", "index.html")],
    ["a deep link, with the shell", "/lab/localhost:4173/topic-01", FALLBACK],
    ["a path that climbs out, with the shell inside", "/..%2F..%2Fsecret", FALLBACK]
  ])("answers %s", (_, url, file) => {
    expect(fileFor(root, url)).toBe(path.join(root, file));
  });

  it("answers nothing for a path it cannot read", () => {
    expect(fileFor(root, "/%E0%A4%A")).toBeUndefined();
  });
});
