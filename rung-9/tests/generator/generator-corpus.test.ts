import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { MASKS, diffSnapshots, formatHunk, jsonDifferences, normaliseFile, textDifference, zipEntries, type Snapshot } from "../../tools/scripts/checks/generator-compare.ts";
import { corpusHunks, formatSnapshot, generateCorpus, parseSnapshot, readSnapshot } from "../../tools/scripts/checks/generator-corpus.ts";

/** A one-entry zip with a given modification time, built by hand so the test controls every byte. */
function zip(name: string, content: string, dosTime: number, compress = false): Buffer {
  const data = Buffer.from(content);
  const body = compress ? deflateRawSync(data) : data;
  const crc = crc32(data);
  const nameBytes = Buffer.from(name);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(compress ? 8 : 0, 8);
  local.writeUInt16LE(dosTime, 10);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(body.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBytes.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(compress ? 8 : 0, 10);
  central.writeUInt16LE(dosTime, 12);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(body.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBytes.length, 28);
  const localRecord = Buffer.concat([local, nameBytes, body]);
  const centralRecord = Buffer.concat([central, nameBytes]);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(centralRecord.length, 12);
  end.writeUInt32LE(localRecord.length, 16);
  return Buffer.concat([localRecord, centralRecord, end]);
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

describe("generator differential: the pieces lifted from the mono-repo", () => {
  describe("normalisation masks", () => {
    it("every mask has a reason", () => {
      expect(MASKS.length).toBeGreaterThan(0);
      for (const mask of MASKS) expect(mask.reason.length, mask.id).toBeGreaterThan(20);
    });

    it("zip-container: the same entries written at different times and compression compare equal", () => {
      const a = normaliseFile("llms/topic-pdfs.zip", zip("00-talk.pdf", "%PDF talk", 0x6000));
      const b = normaliseFile("llms/topic-pdfs.zip", zip("00-talk.pdf", "%PDF talk", 0x7a3c, true));
      expect(a).toEqual(b);
      expect(a.kind).toBe("zip");
    });

    it("zip-container: a changed entry still differs", () => {
      const a = normaliseFile("x.zip", zip("00-talk.pdf", "%PDF talk", 0x6000));
      const b = normaliseFile("x.zip", zip("00-talk.pdf", "%PDF talk v2", 0x6000));
      expect(diffSnapshots("c", "tutors", { "x.zip": a }, { "x.zip": b })).toHaveLength(1);
      expect(zipEntries(zip("a/b.txt", "hi", 0))).toEqual(["a/b.txt d8932aac 2"]);
    });

    it("json-key-order and course-root: reordered keys and a different checkout path compare equal", () => {
      const a = normaliseFile("tutors.json", Buffer.from('{"b":1,"a":"/home/runner/course/x"}'), "/home/runner/course");
      const b = normaliseFile("tutors.json", Buffer.from('{"a":"D:\\\\work\\\\course/x","b":1}'), "D:\\work\\course");
      expect(a).toEqual(b);
    });

    it("line-endings: CRLF and LF text compare equal", () => {
      expect(normaliseFile("Card.vto", Buffer.from("a\r\nb\r\n"))).toEqual(normaliseFile("Card.vto", Buffer.from("a\nb\n")));
    });

    it("keeps unreadable zips and binaries as hashes, text as text", () => {
      expect(normaliseFile("broken.zip", Buffer.from("not a zip")).kind).toBe("binary");
      expect(normaliseFile("img/main.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe])).kind).toBe("binary");
      expect(normaliseFile("netlify.toml", Buffer.from("[[redirects]]")).kind).toBe("text");
    });
  });

  describe("hunks", () => {
    it("addresses array elements by id, so an insertion is one hunk rather than a cascade", () => {
      const base = { los: [{ id: "topic-01", title: "One" }, { id: "topic-02", title: "Two" }] };
      const candidate = { los: [{ id: "topic-00", title: "Zero" }, { id: "topic-01", title: "One" }, { id: "topic-02", title: "Two!" }] };
      expect(jsonDifferences(base, candidate)).toEqual([
        { pointer: "/los/[topic-02]/title", kind: "changed", detail: '"Two" -> "Two!"' },
        { pointer: "/los/[topic-00]", kind: "added", detail: "element added" }
      ]);
    });

    it("reports added and removed keys and index-addressed arrays", () => {
      expect(jsonDifferences({ a: 1, b: [1, 2] }, { b: [1], c: true })).toEqual([
        { pointer: "/a", kind: "removed", detail: "was 1" },
        { pointer: "/b/1", kind: "removed", detail: "was 2" },
        { pointer: "/c", kind: "added", detail: "now true" }
      ]);
    });

    it("summarises a text change as one line range", () => {
      expect(textDifference("a\nb\nc\n", "a\nB\nc\n")).toBe('line 2 -> line 2: "B"');
      expect(textDifference("same", "same")).toBeUndefined();
    });

    it("reports files that appear or disappear", () => {
      const base: Snapshot = { "old.html": { kind: "text", value: "x" } };
      const candidate: Snapshot = { "new.html": { kind: "text", value: "x" } };
      expect(diffSnapshots("synthetic", "tutors-lite", base, candidate).map(formatHunk)).toEqual([
        "synthetic/tutors-lite: new.html (added) new file",
        "synthetic/tutors-lite: old.html (removed) file no longer generated"
      ]);
    });
  });
});

/**
 * Rung 9: the corpus course, generated now and compared with the committed snapshot. See
 * tools/scripts/checks/generator-corpus.ts.
 */
describe("the generator corpus", async () => {
  const now = await generateCorpus();

  it("writes what the snapshot recorded, with both generators", () => {
    expect(corpusHunks(readSnapshot(), now).map(formatHunk)).toEqual([]);
  });

  it("holds all three dynamic kinds: a quiz, a notebook and a whiteboard", () => {
    const course = now.build["tutors.json"];
    const types = new Set<string>();
    const visit = (lo: { type?: string; los?: unknown[] }) => {
      if (lo.type) types.add(lo.type);
      for (const child of lo.los ?? []) visit(child as { type?: string; los?: unknown[] });
    };
    visit(course.value as { los?: unknown[] });
    expect([...types].filter((type) => ["quiz", "notebook", "whiteboard"].includes(type)).sort()).toEqual(["notebook", "quiz", "whiteboard"]);
  });

  it("notices a planted one-character change in a page, and in tutors.json", () => {
    const planted = parseSnapshot(formatSnapshot(now));
    const page = planted.website["index.html"];
    if (page.kind !== "text") throw new Error("index.html is text");
    planted.website["index.html"] = { kind: "text", value: page.value.replace("</title>", "!</title>") };
    const json = planted.build["tutors.json"];
    planted.build["tutors.json"] = { kind: "json", value: { ...(json.value as object), title: "Planted" } };
    expect(corpusHunks(planted, now).map((h) => `${h.generator}: ${h.file}${h.pointer ? "#" + h.pointer : ""}`)).toEqual(["build: tutors.json#/title", "website: index.html"]);
  });

  it("reads back the snapshot it writes", () => {
    expect(parseSnapshot(formatSnapshot(now))).toEqual(now);
  });
});
