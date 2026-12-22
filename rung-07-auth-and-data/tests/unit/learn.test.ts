/**
 * The rung's own small course, in learn/, builds with the rung's own program.
 *
 * This is a check on content, not a requirement on the program, so it is a plain test and not a
 * Rule. The course is copied before it is built, as every fixture is (tests/support/courses.ts):
 * the build writes json/ and html/ beside the course, and a test never writes into the repository.
 */
import { beforeAll, describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson, buildWebsite, validateCourse } from "@tutors/cli";
import type { Finding } from "@tutors/rules";

const learn = fileURLToPath(new URL("../../learn", import.meta.url));

type Lo = { type: string; id: string; los?: Lo[] };

describe("the course in learn/", () => {
  let folder = "";
  let findings: Finding[] = [];
  let exitCodes: number[] = [];
  let topics: Lo[] = [];

  beforeAll(async () => {
    folder = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rung-7-learn-")), "learn");
    // The output of `pnpm learn:build`, if it has been run, is not part of the course.
    fs.cpSync(learn, folder, { recursive: true, filter: (source) => !/[\\/](html|json)$/.test(source) });
    let report = "";
    exitCodes = [validateCourse(folder, { format: "json", write: (text) => (report += text) })];
    findings = JSON.parse(report) as Finding[];
    exitCodes.push(await buildJson(folder), await buildWebsite(folder));
    const course = JSON.parse(fs.readFileSync(path.join(folder, "json", "tutors.json"), "utf8")) as Lo;
    topics = (course.los ?? []).filter((lo) => lo.type === "topic");
  });

  it("validates, builds into tutors.json and builds into a website, each exiting 0", () => {
    expect(exitCodes).toEqual([0, 0, 0]);
  });

  it("passes tutors validate with no errors", () => {
    expect(findings.filter((finding) => finding.severity === "error")).toEqual([]);
  });

  it("has exactly two topics, each with a page in the website", () => {
    expect(topics.map((topic) => topic.id)).toEqual(["topic-01-this-rung", "topic-02-companion"]);
    for (const topic of topics) expect(fs.existsSync(path.join(folder, "html", topic.id, "index.html")), `no page for ${topic.id}`).toBe(true);
  });
});
