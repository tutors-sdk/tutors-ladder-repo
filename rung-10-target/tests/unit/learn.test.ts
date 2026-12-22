/**
 * The rung's own course, in learn/, built by the rung's own `tutors` program.
 *
 * It is the ladder's addition and not a requirement on the product, so it is no Rule. The program runs in a
 * process of its own, as `pnpm learn:build` runs it, on a copy in a temporary folder: the repository is left as
 * it was, and what these tests touch is not counted in the product's coverage.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "../..");
const LEARN = join(ROOT, "learn");
const TSX = createRequire(import.meta.url).resolve("tsx/cli");
const SLOW = 60_000;

let work = "";
let course = "";

beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "rung-10-learn-"));
  course = join(work, "learn");
  // Without the output `pnpm learn:build` may have left there.
  cpSync(LEARN, course, { recursive: true, filter: (source) => !["json", "html"].includes(basename(source)) });
});
afterAll(() => rmSync(work, { recursive: true, force: true }));

const tutors = (...args: string[]) => spawnSync(process.execPath, [TSX, join(ROOT, "src/apps/cli/main.ts"), ...args], { cwd: course, encoding: "utf8" });

interface Lo {
  type: string;
  title: string;
  los?: Lo[];
}

describe("the course in learn/", () => {
  it("validates with no error", () => {
    const { status, stdout } = tutors("validate", ".", "--format", "json");
    const findings: { severity: string }[] = JSON.parse(stdout);
    expect(findings.filter((finding) => finding.severity === "error")).toEqual([]);
    expect(status).toBe(0);
  }, SLOW);

  it("builds into tutors.json with exactly two topics, the rung and its companion", () => {
    expect(tutors("build").status).toBe(0);
    const built: Lo = JSON.parse(readFileSync(join(course, "json/tutors.json"), "utf8"));
    expect((built.los ?? []).filter((lo) => lo.type === "topic").map((lo) => lo.title)).toEqual(["This rung", "The companion"]);
  }, SLOW);

  it("builds into a website with a page for every note", () => {
    expect(tutors("website").status).toBe(0);
    const notes = readdirSync(LEARN, { recursive: true, encoding: "utf8" }).filter((path) => /^topic-[^\\/]+[\\/]note-[^\\/]+$/.test(path));
    expect(notes).toHaveLength(6);
    expect(notes.filter((note) => !existsSync(join(course, "html", note, "index.html")))).toEqual([]);
  }, SLOW);
});
