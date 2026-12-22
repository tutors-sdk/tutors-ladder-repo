/**
 * The rung's own small course, in learn/, builds with the rung's own program.
 *
 * A check on content, not a requirement on the program: every rung carries a very small Tutors
 * course about itself, and a course this rung's tutors could not build, or that its validator found
 * fault with, would teach one thing while the code did another. The two topics are fixed so every
 * rung's course has the same shape: this rung, and the companion. Validation is strict because the
 * course is the ladder's own.
 *
 * The course is copied to a temporary folder first, so a test run never writes json/ or html/
 * into learn/.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson, buildWebsite, validateCourse } from "@tutors/cli";

const LEARN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "learn");

function copyOfLearn(): string {
  const folder = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rung-8-learn-")), "learn");
  fs.cpSync(LEARN, folder, { recursive: true, filter: (source) => !/[\\/](html|json)$/.test(source) });
  return folder;
}

describe("the course in learn/", () => {
  it("builds into tutors.json and a website, with exactly the two topics", async () => {
    const folder = copyOfLearn();
    expect(await buildJson(folder)).toBe(0);
    expect(await buildWebsite(folder)).toBe(0);

    const course = JSON.parse(fs.readFileSync(path.join(folder, "json", "tutors.json"), "utf8")) as { los: { type: string; id: string }[] };
    const topics = course.los.filter((lo) => lo.type === "topic").map((lo) => lo.id);
    expect(topics).toEqual(["topic-01-this-rung", "topic-02-companion"]);
    expect(fs.existsSync(path.join(folder, "html", "index.html"))).toBe(true);
  });

  it("passes tutors validate --strict with no findings", () => {
    let report = "";
    const exitCode = validateCourse(copyOfLearn(), { format: "json", strict: true, write: (text) => (report += text) });
    expect(JSON.parse(report), report).toEqual([]);
    expect(exitCode).toBe(0);
  });
});
