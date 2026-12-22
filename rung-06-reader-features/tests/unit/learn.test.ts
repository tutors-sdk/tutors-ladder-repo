/**
 * The rung's small course in learn/ builds with the rung's own program.
 *
 * Not a requirement on the program, so not a Rule: learn/ is content, and this checks that the
 * content still fits the format the rung documents. `pnpm learn:build` runs the same three commands
 * on the folder itself. The course is copied first, as every fixture is, so a test run never
 * writes html/ or json/ into the repository's own learn/ folder.
 */
import { beforeEach, describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson, buildWebsite, validateCourse } from "@tutors/cli";
import type { Finding } from "@tutors/rules";

const LEARN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "learn");

describe("the course in learn/", () => {
  let folder = "";

  beforeEach(() => {
    folder = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rung-6-learn-")), "learn");
    fs.cpSync(LEARN, folder, { recursive: true, filter: (source) => !["html", "json"].includes(path.basename(source)) });
  });

  it("builds into a website", async () => {
    expect(await buildWebsite(folder)).toBe(0);
    expect(fs.existsSync(path.join(folder, "html", "index.html"))).toBe(true);
  });

  it("builds into a tutors.json of exactly two topics", async () => {
    expect(await buildJson(folder)).toBe(0);
    const course = JSON.parse(fs.readFileSync(path.join(folder, "json", "tutors.json"), "utf8")) as { los: { type: string; title: string }[] };
    expect(course.los.map((lo) => lo.type)).toEqual(["topic", "topic"]);
    expect(course.los.map((lo) => lo.title)).toEqual(["This rung", "The companion"]);
  });

  it("passes tutors validate with no findings", () => {
    let findings: Finding[] = [];
    expect(validateCourse(folder, { format: "json", write: (text) => (findings = JSON.parse(text) as Finding[]) })).toBe(0);
    expect(findings).toEqual([]);
  });
});
