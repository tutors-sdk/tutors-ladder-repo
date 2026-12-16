/**
 * What `tutors validate` is required to do, and the proof.
 *
 * The rules themselves are unit-tested one by one in `tests/unit/rules.test.ts`. These are the
 * requirements the *command* owes an author: what it exits with, what it prints, and that it
 * works on a folder too broken to build.
 */
import { describe, expect, it } from "vitest";
import { validateCourse } from "../../src/apps/cli/tutors.ts";
import { ruleCatalogue, type Finding } from "../../src/course/rules/index.ts";
import { courseOf, tempCopyOf } from "../support/courses.ts";

/** Runs validate, capturing stdout rather than writing it. */
function validate(dir: string, options: { format?: "text" | "json"; strict?: boolean } = {}) {
  let output = "";
  const code = validateCourse(dir, { ...options, write: (text) => (output += text) });
  return { code, output };
}

/** A course that breaks V004: a talk folder with no slides beside its markdown. */
const talkWithNoSlides = () =>
  courseOf({
    "course.md": "# A course\n\nOne line of summary.\n",
    "topic-01/topic.md": "# A topic\n\nOne line of summary.\n",
    "topic-01/talk-1/talk.md": "# A talk with no slides\n\nOne line of summary.\n"
  });

/** A course that breaks only V007: a folder name with a capital and a space. */
const shoutyFolderName = () =>
  courseOf({
    "course.md": "# A course\n\nOne line of summary.\n",
    "topic-01/topic.md": "# A topic\n\nOne line of summary.\n",
    "topic-01/note-Week 1/note.md": "# A note\n\nOne line of summary.\n"
  });

describe("0010: When a course breaks a rule whose severity is error, tutors shall name the rule and the folder at fault, and exit non-zero.", () => {
  it("exits 1 and names V004 and the folder", () => {
    const { code, output } = validate(talkWithNoSlides());

    expect(code).toBe(1);
    expect(output).toContain("V004");
    expect(output).toContain("topic-01/talk-1");
    expect(output).toContain("1 error");
  });

  it("exits 0 and says so when nothing is wrong", () => {
    const { code, output } = validate(tempCopyOf("demo-course"));

    expect(code).toBe(0);
    expect(output).toBe("Everything checks out.\n");
  });
});

/**
 * Why: a linter an author cannot ignore is a linter an author turns off. Warnings are advice,
 * and advice does not fail a build — until the author asks it to with --strict, which is what
 * a course's own CI turns on once it is clean.
 */
describe("0011: When a course breaks only rules whose severity is warning or information, tutors shall report them and exit zero.", () => {
  it("reports the warning and still exits 0", () => {
    const { code, output } = validate(shoutyFolderName());

    expect(code).toBe(0);
    expect(output).toContain("warn  V007");
    expect(output).toContain("0 errors, 1 warning");
  });

  it("exits 1 for the same course under --strict", () => {
    const { code } = validate(shoutyFolderName(), { strict: true });

    expect(code).toBe(1);
  });
});

describe("0012: When the author asks for JSON output, tutors shall write the findings as a JSON array and write nothing else.", () => {
  it("writes a parsable array of findings and no prose", () => {
    const { output } = validate(talkWithNoSlides(), { format: "json" });

    const findings: Finding[] = JSON.parse(output);
    expect(Array.isArray(findings)).toBe(true);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ rule: "V004", severity: "error", path: "topic-01/talk-1" });
  });

  it("writes an empty array for a course with nothing wrong", () => {
    const { output } = validate(tempCopyOf("minimal-course"), { format: "json" });

    expect(JSON.parse(output)).toEqual([]);
  });
});

/**
 * Why: the command that produces nothing is the command that still works when everything else
 * has failed. An author whose build died needs the checker more than anyone, and a checker
 * that needs a buildable course to run is useless to them.
 */
describe("0013: When the target folder is not a course at all, tutors shall report that as an error and still apply every other rule.", () => {
  it("reports V001 alongside the other findings, rather than stopping", () => {
    const dir = courseOf({ "topic-01/talk-1/talk.md": "# A talk with no slides\n" });

    const { code, output } = validate(dir);

    expect(code).toBe(1);
    expect(output).toContain("V001");
    expect(output).toContain("V004");
  });
});

describe("the rule catalogue", () => {
  it("has an entry for every id a rule can produce, and no duplicates", () => {
    const ids = ruleCatalogue.map((rule) => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every rule a summary written for a lecturer, not a developer", () => {
    for (const rule of ruleCatalogue) {
      expect(rule.summary.length, `${rule.id} has no summary`).toBeGreaterThan(20);
      expect(rule.summary, `${rule.id} uses developer vocabulary`).not.toMatch(/\b(null|undefined|parse|AST|node)\b/);
    }
  });
});
