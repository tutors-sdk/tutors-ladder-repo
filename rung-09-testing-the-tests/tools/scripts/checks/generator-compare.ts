import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { toPosix, walk } from "./lib/repo.ts";

/**
 * Generator differential: pure pieces. A generator run is reduced to a snapshot
 * (normalised file contents), and two snapshots are diffed into hunks.
 *
 * Lifted from the mono-repo's scripts/checks/generator-compare.ts. Trimmed: the claims file
 * (every upstream hunk must be claimed by an intended change, against a base the PR's generator is
 * compared with) and the YAML corpus manifest. The ladder compares with a committed snapshot instead,
 * which needs neither git nor the network; see generator-corpus.ts.
 */

/* ---------------- masks ---------------- */

/**
 * Everything the normaliser hides. A mask is a blind spot somebody chose, so
 * each one carries its reason; adding one is a reviewed change to this list.
 */
export const MASKS: readonly { id: string; reason: string }[] = [
  {
    id: "zip-container",
    reason:
      "archiver stamps each zip entry with the current time and compression output can vary, so zips compare by entry name, CRC-32 and size only"
  },
  {
    id: "json-key-order",
    reason: "tutors.json consumers read keys by name; object key order is compared sorted"
  },
  {
    id: "line-endings",
    reason:
      "a Windows checkout with core.autocrlf gives templates CRLF line endings while git archive and Linux give LF; text compares with LF line endings"
  },
  {
    id: "course-root",
    reason:
      "the absolute path of the course folder differs between checkouts and CI runners; it is replaced with <COURSE> in text and JSON"
  }
];

/* ---------------- snapshots ---------------- */

export type SnapshotEntry =
  | { kind: "json"; value: unknown }
  | { kind: "text"; value: string }
  | { kind: "zip"; value: string[] }
  | { kind: "binary"; value: string };

/** Output of one generator over one corpus entry: repo-style relative path -> normalised content. */
export type Snapshot = Record<string, SnapshotEntry>;

const TEXT_EXTENSIONS = new Set(["html", "htm", "txt", "md", "toml", "yaml", "yml", "vto", "css", "js", "xml", "svg", "excalidraw", "ipynb"]);

function extension(path: string): string {
  const dot = path.lastIndexOf(".");
  return dot > path.lastIndexOf("/") ? path.slice(dot + 1).toLowerCase() : "";
}

function sha256(buffer: Uint8Array): string {
  return createHash("sha256").update(buffer).digest("hex");
}

/** Entries of a zip archive from its central directory: `name crc32 size`, sorted. */
export function zipEntries(buffer: Buffer): string[] {
  const EOCD = 0x06054b50;
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 22 - 0xffff); i--) {
    if (buffer.readUInt32LE(i) === EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("no end-of-central-directory record");
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries: string[] = [];
  for (let n = 0; n < count; n++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error(`bad central directory header at ${offset}`);
    const crc = buffer.readUInt32LE(offset + 16).toString(16).padStart(8, "0");
    const size = buffer.readUInt32LE(offset + 24);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const name = buffer.toString("utf8", offset + 46, offset + 46 + nameLength);
    entries.push(`${name} ${crc} ${size}`);
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries.sort();
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as object)
        .sort()
        .map((key) => [key, sortKeys((value as Record<string, unknown>)[key])])
    );
  }
  return value;
}

function maskCourseRoot(text: string, courseRoot?: string): string {
  if (!courseRoot) return text;
  const variants = new Set([courseRoot, courseRoot.replaceAll("\\", "/"), courseRoot.replaceAll("\\", "\\\\"), courseRoot.replaceAll("/", "\\")]);
  let out = text;
  for (const variant of [...variants].sort((a, b) => b.length - a.length)) out = out.split(variant).join("<COURSE>");
  return out;
}

/** Normalise one output file according to MASKS. */
export function normaliseFile(path: string, content: Buffer, courseRoot?: string): SnapshotEntry {
  const ext = extension(path);
  if (ext === "zip") {
    try {
      return { kind: "zip", value: zipEntries(content) };
    } catch (error) {
      return { kind: "binary", value: `unreadable zip (${(error as Error).message}) ${sha256(content)}` };
    }
  }
  if (ext === "json") {
    const text = maskCourseRoot(content.toString("utf8"), courseRoot);
    try {
      return { kind: "json", value: sortKeys(JSON.parse(text)) };
    } catch {
      return { kind: "text", value: text };
    }
  }
  if (TEXT_EXTENSIONS.has(ext) || ext === "") {
    const text = content.toString("utf8");
    // Files that are not valid UTF-8 are binary whatever their name says.
    if (!text.includes(String.fromCharCode(0xfffd))) return { kind: "text", value: maskCourseRoot(text.replace(/\r\n/g, "\n"), courseRoot) };
  }
  return { kind: "binary", value: sha256(content) };
}

/** Read a generator output folder into a snapshot. */
export function snapshotDirectory(dir: string, courseRoot?: string): Snapshot {
  const snapshot: Snapshot = {};
  const files = walk(dir, () => true, new Set()).map((path) => ({ path, rel: toPosix(path, dir) }));
  for (const { path, rel } of files.sort((a, b) => a.rel.localeCompare(b.rel))) {
    snapshot[rel] = normaliseFile(rel, readFileSync(path), courseRoot);
  }
  return snapshot;
}

/* ---------------- hunks ---------------- */

export type HunkKind = "added" | "removed" | "changed";

export interface Hunk {
  corpus: string;
  generator: string;
  file: string;
  /** Location inside a JSON file; array elements with a unique `id` are addressed as `[id]`. */
  pointer?: string;
  kind: HunkKind;
  detail: string;
}

export function formatHunk(hunk: Hunk): string {
  const where = hunk.pointer ? `${hunk.file}#${hunk.pointer}` : hunk.file;
  return `${hunk.corpus}/${hunk.generator}: ${where} (${hunk.kind}) ${hunk.detail}`;
}

function preview(value: unknown): string {
  const text = typeof value === "string" ? JSON.stringify(value) : JSON.stringify(value) ?? String(value);
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
}

function elementKeys(items: unknown[]): string[] | undefined {
  const ids = items.map((item) =>
    item && typeof item === "object" && typeof (item as { id?: unknown }).id === "string" ? `[${(item as { id: string }).id}]` : undefined
  );
  if (ids.some((id) => id === undefined)) return undefined;
  return new Set(ids).size === ids.length ? (ids as string[]) : undefined;
}

/** Leaf-level differences between two JSON values, as pointer + kind + detail. */
export function jsonDifferences(base: unknown, candidate: unknown, pointer = ""): { pointer: string; kind: HunkKind; detail: string }[] {
  if (JSON.stringify(base) === JSON.stringify(candidate)) return [];
  const bothArrays = Array.isArray(base) && Array.isArray(candidate);
  const bothObjects = !bothArrays && base !== null && candidate !== null && typeof base === "object" && typeof candidate === "object" && !Array.isArray(base) && !Array.isArray(candidate);

  if (bothArrays) {
    const a = base as unknown[];
    const b = candidate as unknown[];
    const aKeys = elementKeys(a);
    const bKeys = elementKeys(b);
    const out: { pointer: string; kind: HunkKind; detail: string }[] = [];
    if (aKeys && bKeys) {
      const aMap = new Map(aKeys.map((key, i) => [key, a[i]]));
      const bMap = new Map(bKeys.map((key, i) => [key, b[i]]));
      for (const key of aKeys) {
        if (!bMap.has(key)) out.push({ pointer: `${pointer}/${key}`, kind: "removed", detail: "element removed" });
        else out.push(...jsonDifferences(aMap.get(key), bMap.get(key), `${pointer}/${key}`));
      }
      for (const key of bKeys) if (!aMap.has(key)) out.push({ pointer: `${pointer}/${key}`, kind: "added", detail: "element added" });
      const sharedOrderA = aKeys.filter((key) => bMap.has(key));
      const sharedOrderB = bKeys.filter((key) => aMap.has(key));
      if (sharedOrderA.join() !== sharedOrderB.join()) out.push({ pointer, kind: "changed", detail: "elements reordered" });
      return out;
    }
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if (i >= b.length) out.push({ pointer: `${pointer}/${i}`, kind: "removed", detail: `was ${preview(a[i])}` });
      else if (i >= a.length) out.push({ pointer: `${pointer}/${i}`, kind: "added", detail: `now ${preview(b[i])}` });
      else out.push(...jsonDifferences(a[i], b[i], `${pointer}/${i}`));
    }
    return out;
  }

  if (bothObjects) {
    const a = base as Record<string, unknown>;
    const b = candidate as Record<string, unknown>;
    const out: { pointer: string; kind: HunkKind; detail: string }[] = [];
    for (const key of Object.keys(a)) {
      if (!(key in b)) out.push({ pointer: `${pointer}/${key}`, kind: "removed", detail: `was ${preview(a[key])}` });
      else out.push(...jsonDifferences(a[key], b[key], `${pointer}/${key}`));
    }
    for (const key of Object.keys(b)) if (!(key in a)) out.push({ pointer: `${pointer}/${key}`, kind: "added", detail: `now ${preview(b[key])}` });
    return out;
  }

  return [{ pointer: pointer || "/", kind: "changed", detail: `${preview(base)} -> ${preview(candidate)}` }];
}

/** One hunk per differing text file: the changed line range after trimming the common prefix and suffix. */
export function textDifference(base: string, candidate: string): string | undefined {
  if (base === candidate) return undefined;
  const a = base.split(/\r?\n/);
  const b = candidate.split(/\r?\n/);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length - 1;
  let endB = b.length - 1;
  while (endA >= start && endB >= start && a[endA] === b[endB]) {
    endA--;
    endB--;
  }
  const range = (from: number, to: number) => (to < from ? `after line ${from}` : from === to ? `line ${from + 1}` : `lines ${from + 1}-${to + 1}`);
  const first = b[start] ?? a[start] ?? "";
  return `${range(start, endA)} -> ${range(start, endB)}: ${preview(first.trim())}`;
}

export function diffSnapshots(corpus: string, generator: string, base: Snapshot, candidate: Snapshot): Hunk[] {
  const hunks: Hunk[] = [];
  const files = [...new Set([...Object.keys(base), ...Object.keys(candidate)])].sort();
  for (const file of files) {
    const a = base[file];
    const b = candidate[file];
    const hunk = (kind: HunkKind, detail: string, pointer?: string) => hunks.push({ corpus, generator, file, pointer, kind, detail });
    if (!b) {
      hunk("removed", "file no longer generated");
    } else if (!a) {
      hunk("added", "new file");
    } else if (a.kind !== b.kind) {
      hunk("changed", `content kind ${a.kind} -> ${b.kind}`);
    } else if (a.kind === "json") {
      for (const d of jsonDifferences(a.value, b.value)) hunk(d.kind, d.detail, d.pointer);
    } else if (a.kind === "text") {
      const detail = textDifference(a.value, b.value as string);
      if (detail) hunk("changed", detail);
    } else if (a.kind === "zip") {
      const before = new Set(a.value);
      const after = new Set(b.value as string[]);
      const removed = a.value.filter((entry) => !after.has(entry));
      const added = (b.value as string[]).filter((entry) => !before.has(entry));
      if (removed.length || added.length) hunk("changed", `zip entries -[${removed.join(", ")}] +[${added.join(", ")}]`);
    } else if (a.value !== b.value) {
      hunk("changed", `binary content ${String(a.value).slice(0, 12)} -> ${String(b.value).slice(0, 12)}`);
    }
  }
  return hunks;
}
