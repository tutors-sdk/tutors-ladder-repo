/**
 * The rung's own course, in learn/, built by the rung's own program.
 *
 * Not a requirement on the program, so not a Rule: a check that the course explaining this rung is
 * one the rung's `tutors` accepts. It validates with no error, and builds as tutors.json and as a
 * website with exactly two topics. `pnpm learn:build` builds it in place, where git ignores json/ and
 * html/; the test builds a temporary copy, so it leaves nothing in the repository.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson, buildWebsite, validateCourse } from "@tutors/cli";
import type { Finding } from "@tutors/rules";
import { filesUnder } from "../support/courses.ts";

const learn = fileURLToPath(new URL("../../learn", import.meta.url));

/** A copy of learn/, without any output `pnpm learn:build` left in it, in a temporary folder of the same name. */
function tempCopyOfLearn(): string {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rung-9-learn-")), "learn");
  fs.cpSync(learn, dir, { recursive: true, filter: (source) => !["html", "json"].includes(path.basename(source)) });
  return dir;
}

/** The note folders of learn/, as `topic-…/note-…`, read from the course itself. */
function noteFolders(): string[] {
  return fs
    .readdirSync(learn)
    .filter((name) => name.startsWith("topic-"))
    .flatMap((topic) =>
      fs
        .readdirSync(path.join(learn, topic))
        .filter((name) => name.startsWith("note-"))
        .map((note) => `${topic}/${note}`)
    );
}

interface Lo {
  type: string;
  title: string;
  los?: Lo[];
}

describe("the course in learn/", () => {
  it("validates with no error", () => {
    let report = "";
    const exitCode = validateCourse(tempCopyOfLearn(), { format: "json", write: (text) => (report += text) });
    expect((JSON.parse(report) as Finding[]).filter((finding) => finding.severity === "error")).toEqual([]);
    expect(exitCode).toBe(0);
  });

  it("builds into tutors.json with exactly two topics, the rung and its companion", async () => {
    const folder = tempCopyOfLearn();
    expect(await buildJson(folder)).toBe(0);
    const course = JSON.parse(fs.readFileSync(path.join(folder, "json", "tutors.json"), "utf8")) as Lo;
    expect((course.los ?? []).filter((lo) => lo.type === "topic").map((lo) => lo.title)).toEqual(["This rung", "The companion"]);
  });

  it("builds into a website with a page for every note", async () => {
    const folder = tempCopyOfLearn();
    expect(await buildWebsite(folder)).toBe(0);
    const pages = filesUnder(path.join(folder, "html"), (name) => name.endsWith(".html")).map((page) => page.split(path.sep).join("/"));
    const notes = noteFolders();
    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes) expect(pages, `no page for ${note}`).toContain(`${note}/index.html`);
  });
});
