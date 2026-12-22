/**
 * The small course in learn/, built by this rung's own program.
 *
 * Not a requirement: nothing here is owed to a course author or a reader, so it is a unit test
 * beside seams.test.ts rather than a Rule in tests/bdd/. What it holds is that the course
 * explaining this rung is itself a course this rung can check and build: validated with no
 * errors, built into a site and into tutors.json, and shaped as exactly two topics.
 *
 * The course is copied first, so the test never writes into learn/.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson, buildWebsite, validateCourse } from "@tutors/cli";
import type { Finding } from "@tutors/rules";

const learn = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "learn");
const OUTPUT = new Set(["html", "json"]);

/** A copy of learn/ in a temporary folder of the same name, without any earlier build output. */
function copyOfLearn(): string {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rung-5-learn-")), "learn");
  fs.cpSync(learn, dir, {
    recursive: true,
    filter: (source) => !OUTPUT.has(path.relative(learn, source).split(path.sep)[0] ?? "")
  });
  return dir;
}

describe("the course in learn/", () => {
  it("passes tutors validate with no errors", () => {
    let report = "";
    const exitCode = validateCourse(copyOfLearn(), { format: "json", write: (text) => (report += text) });
    const findings: Finding[] = JSON.parse(report);
    expect(findings.filter((finding) => finding.severity === "error"), JSON.stringify(findings, null, 2)).toEqual([]);
    expect(exitCode).toBe(0);
  });

  it("builds into a site with tutors website", async () => {
    const dir = copyOfLearn();
    expect(await buildWebsite(dir)).toBe(0);
    expect(fs.existsSync(path.join(dir, "html", "index.html"))).toBe(true);
  }, 60_000);

  it("builds into tutors.json with tutors build, holding exactly two topics", async () => {
    const dir = copyOfLearn();
    expect(await buildJson(dir)).toBe(0);
    const course = JSON.parse(fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8"));
    expect(course.los.map((lo: { type: string; id: string }) => `${lo.type} ${lo.id}`)).toEqual([
      "topic topic-01-this-rung",
      "topic topic-02-companion"
    ]);
  }, 60_000);
});
