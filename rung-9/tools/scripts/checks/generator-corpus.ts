/**
 * The generator corpus: did the output change for a real course?
 *
 *   node tools/scripts/checks/generator-corpus.ts            # generate, compare with the snapshot
 *   node tools/scripts/checks/generator-corpus.ts --write    # record a change you meant to make
 *
 * The corpus is upstream's synthetic course (tests/generator/corpus/synthetic-course): every kind of
 * learning object, titles and file names in Irish and Japanese, an empty topic, a hidden one and
 * folders the generator prunes. The ladder adds a quiz, so all three dynamic kinds are there: the
 * notebook and the whiteboard upstream's corpus holds, and the quiz. Both of the ladder's generators
 * run over it: `tutors build` (json/, which upstream calls `tutors`) and `tutors website` (html/,
 * upstream's `tutors-lite` in spirit). Their output, normalised by generator-compare.ts's masks, is
 * compared with tests/generator/snapshot/synthetic-course.json, and every difference is a hunk.
 *
 * Upstream compares the working tree's generator with the base branch's, generating both, and every
 * difference must be claimed with a reason (scripts/checks/generator-diff.ts). That needs git, and
 * two of its corpus courses come from GitHub. The ladder compares with a committed snapshot instead,
 * so `pnpm check` needs neither: a change to the output is a change to the snapshot, written with
 * `--write` and read in review, as the golden tutors.json has been since rung 2.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson, buildWebsite } from "@tutors/cli";
import { diffSnapshots, formatHunk, snapshotDirectory, type Hunk, type Snapshot } from "./generator-compare.ts";
import { REPO_ROOT } from "./lib/repo.ts";

export const CORPUS = "synthetic-course";
export const CORPUS_DIR = join(REPO_ROOT, "tests/generator/corpus", CORPUS);
export const SNAPSHOT_FILE = join(REPO_ROOT, "tests/generator/snapshot", `${CORPUS}.json`);

/** The ladder's two generators and the folder each writes. */
export const GENERATORS = { build: { folder: "json", run: buildJson }, website: { folder: "html", run: buildWebsite } } as const;
export type GeneratorName = keyof typeof GENERATORS;

export type CorpusSnapshot = Record<GeneratorName, Snapshot>;

/** Generate the corpus with both generators, each in a fresh copy, and snapshot what they write. */
export async function generateCorpus(): Promise<CorpusSnapshot> {
  const out = {} as CorpusSnapshot;
  for (const [name, { folder, run }] of Object.entries(GENERATORS) as [GeneratorName, (typeof GENERATORS)[GeneratorName]][]) {
    const parent = mkdtempSync(join(tmpdir(), "tutors-corpus-"));
    // The course's id is its folder's name, so the copy keeps it.
    const course = join(parent, CORPUS);
    try {
      cpSync(CORPUS_DIR, course, { recursive: true });
      const silence = process.stdout.write;
      process.stdout.write = () => true;
      let code: number;
      try {
        code = await run(course);
      } finally {
        process.stdout.write = silence;
      }
      if (code !== 0) throw new Error(`tutors ${name} exited ${code} over the corpus course`);
      out[name] = snapshotDirectory(join(course, folder), course);
    } finally {
      rmSync(parent, { recursive: true, force: true });
    }
  }
  return out;
}

/**
 * The snapshot as committed: a text file's content as a list of its lines, so a change to one line of
 * a page is one line of the snapshot's diff in review, not the whole page on one line.
 */
export function formatSnapshot(snapshot: CorpusSnapshot): string {
  const lines = (entries: Snapshot) => Object.fromEntries(Object.entries(entries).map(([file, entry]) => [file, entry.kind === "text" ? { kind: "text", lines: entry.value.split("\n") } : entry]));
  return JSON.stringify({ build: lines(snapshot.build), website: lines(snapshot.website) }, null, 1) + "\n";
}

export function parseSnapshot(text: string): CorpusSnapshot {
  const raw = JSON.parse(text) as Record<GeneratorName, Record<string, { kind: string; value?: unknown; lines?: string[] }>>;
  const entries = (files: Record<string, { kind: string; value?: unknown; lines?: string[] }>): Snapshot =>
    Object.fromEntries(Object.entries(files).map(([file, entry]) => [file, (entry.kind === "text" ? { kind: "text", value: (entry.lines ?? []).join("\n") } : entry) as Snapshot[string]]));
  return { build: entries(raw.build ?? {}), website: entries(raw.website ?? {}) };
}

export function readSnapshot(): CorpusSnapshot {
  return parseSnapshot(readFileSync(SNAPSHOT_FILE, "utf8"));
}

/** Every difference between the committed snapshot and what the generators write now. */
export function corpusHunks(committed: CorpusSnapshot, now: CorpusSnapshot): Hunk[] {
  return (Object.keys(GENERATORS) as GeneratorName[]).flatMap((name) => diffSnapshots(CORPUS, name, committed[name] ?? {}, now[name] ?? {}));
}

async function main(argv: string[]) {
  const now = await generateCorpus();
  if (argv.includes("--write")) {
    writeFileSync(SNAPSHOT_FILE, formatSnapshot(now));
    process.stdout.write(`wrote ${SNAPSHOT_FILE}: read the diff before committing it\n`);
    return;
  }
  const hunks = corpusHunks(readSnapshot(), now);
  for (const hunk of hunks) process.stdout.write(formatHunk(hunk) + "\n");
  if (hunks.length > 0) {
    process.stdout.write(`generator corpus: ${hunks.length} difference(s) from the snapshot. If you meant them, --write and review the diff.\n`);
    process.exit(1);
  }
  process.stdout.write("generator corpus: the output is the snapshot's\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
