/**
 * The small course in `learn/` is built by this rung's own program.
 *
 * `pnpm learn:build` runs `tutors build` and `tutors website` on `learn/`. This test holds the same
 * promise without writing into the folder: it copies `learn/` to a temporary folder, builds it
 * both ways, counts its topics and validates it. If a later change to the generator or the rules
 * breaks the course a learner reads first, this is where it shows.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson, buildWebsite, validateCourse } from "@tutors/cli";

const here = path.dirname(fileURLToPath(import.meta.url));
const learn = path.join(here, "..", "..", "learn");

function tempCopyOfLearn(): string {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rung-4-learn-")), "learn");
  fs.cpSync(learn, dir, {
    recursive: true,
    filter: (source) => !["html", "json"].includes(path.basename(source))
  });
  return dir;
}

describe("the course in learn/", () => {
  it("builds into tutors.json with exactly two topics", async () => {
    const dir = tempCopyOfLearn();
    expect(await buildJson(dir)).toBe(0);

    const course = JSON.parse(fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8")) as {
      los: { type: string; id: string }[];
    };
    const topics = course.los.filter((lo) => lo.type === "topic").map((lo) => lo.id);
    expect(topics).toEqual(["topic-01-this-rung", "topic-02-companion"]);
    expect(course.los).toHaveLength(2);
  });

  it("builds into a website", async () => {
    const dir = tempCopyOfLearn();
    expect(await buildWebsite(dir)).toBe(0);
    expect(fs.existsSync(path.join(dir, "html", "index.html"))).toBe(true);
  });

  it("passes tutors validate with no errors", () => {
    let report = "";
    const code = validateCourse(tempCopyOfLearn(), { format: "json", write: (text) => (report += text) });
    const findings = JSON.parse(report) as { severity: string }[];
    expect(findings.filter((finding) => finding.severity === "error")).toEqual([]);
    expect(code).toBe(0);
  });
});
