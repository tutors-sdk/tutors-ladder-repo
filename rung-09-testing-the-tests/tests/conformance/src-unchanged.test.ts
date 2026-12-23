import { describe, expect, it } from "vitest";
import { contentHash, formatManifest, hashWorkingTree, parseManifest, readManifest, srcDifferences } from "../../tools/scripts/checks/src-unchanged.ts";

/**
 * Rung 9 tests the tests and changes no product code: its src/ is rung 8's at cbcc844, file for file.
 * See tools/scripts/checks/src-unchanged.ts for how the manifest was written.
 */
describe("src/ is rung 8's", () => {
  it("holds every file the manifest lists, each with rung 8's content, and nothing more", () => {
    const manifest = readManifest();
    expect(manifest.size).toBe(360);
    expect(srcDifferences(manifest, hashWorkingTree())).toEqual([]);
  });

  it("names a changed, a missing and an added file", () => {
    const expected = new Map([
      ["src/a.ts", "1".repeat(64)],
      ["src/b.ts", "2".repeat(64)]
    ]);
    const actual = new Map([
      ["src/a.ts", "9".repeat(64)],
      ["src/c.ts", "3".repeat(64)]
    ]);
    expect(srcDifferences(expected, actual)).toEqual(["added: src/c.ts", "changed: src/a.ts", "missing: src/b.ts"]);
  });

  it("reads Windows line endings as LF, and nothing else as equal", () => {
    expect(contentHash(Buffer.from("a\r\nb\r\n"))).toBe(contentHash(Buffer.from("a\nb\n")));
    expect(contentHash(Buffer.from("a\nb\n"))).not.toBe(contentHash(Buffer.from("a\nb")));
  });

  it("writes and reads the manifest in sha256sum's form", () => {
    const manifest = new Map([["src/x [y].ts", "a".repeat(64)]]);
    expect(formatManifest(manifest)).toBe(`${"a".repeat(64)}  src/x [y].ts\n`);
    expect(parseManifest(formatManifest(manifest))).toEqual(manifest);
  });
});
