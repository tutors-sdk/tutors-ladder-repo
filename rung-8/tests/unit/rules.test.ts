/**
 * Each rule, fired once and not fired once.
 *
 * A linter whose rules only ever run against good courses proves nothing: every one of these
 * would pass if the rule returned the empty array. So each rule gets a course that breaks it
 * and a course that does not, and the pair is the test.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildCourseTree, v001, v002, v003, v004, v005, v007, v008, v012, v013v014 } from "@tutors/rules";
import { courseOf } from "../support/courses.ts";

const GOOD = "# A title\n\nOne line of summary.\n";

/** The tree, and a reader for the content rules. */
function treeOf(files: Record<string, string>) {
  const dir = courseOf(files);
  return { tree: buildCourseTree(dir), read: (relative: string) => fs.readFileSync(path.join(dir, relative), "utf8") };
}

const paths = (findings: { path: string }[]) => findings.map((finding) => finding.path);

describe("V001 — the course folder has a course.md", () => {
  it("fires when it does not", () => {
    expect(v001(treeOf({ "topic-01/topic.md": GOOD }).tree)).toHaveLength(1);
  });

  it("stays quiet when it does", () => {
    expect(v001(treeOf({ "course.md": GOOD }).tree)).toEqual([]);
  });
});

describe("V002 — a folder with no kind in its name, and none above it, is invisible", () => {
  it("fires on a folder of material the generator will drop", () => {
    const { tree } = treeOf({ "course.md": GOOD, "week-one/note-1/note.md": GOOD });

    const findings = v002(tree);

    expect(paths(findings)).toEqual(["week-one"]);
    expect(findings[0]!.suggestedName).toBe("topic-week-one");
  });

  it("stays quiet about an untyped folder inside a typed one, which the generator keeps", () => {
    // note-1/img/ has no kind of its own, but note-1 does, so the generator reads img/ as
    // part of that note. This is the case that makes the rule worth writing carefully.
    expect(v002(treeOf({ "course.md": GOOD, "note-1/note.md": GOOD, "note-1/img/main.png": "x" }).tree)).toEqual([]);
  });

  it("stays quiet about an untyped folder holding no course material", () => {
    expect(v002(treeOf({ "course.md": GOOD, "scripts/build.sh": "#!/bin/sh\n" }).tree)).toEqual([]);
  });
});

describe("V003 — every unit, side and topic has a descriptor .md", () => {
  it("fires on a topic with no markdown at all", () => {
    expect(paths(v003(treeOf({ "course.md": GOOD, "topic-01/note-1/note.md": GOOD }).tree))).toEqual(["topic-01"]);
  });

  it("accepts a descriptor under any name", () => {
    expect(v003(treeOf({ "course.md": GOOD, "topic-01/anything-at-all.md": GOOD }).tree)).toEqual([]);
  });
});

describe("V004 — each kind holds the files that make it that kind", () => {
  it("fires on a talk with no slides", () => {
    expect(paths(v004(treeOf({ "course.md": GOOD, "talk-1/talk.md": GOOD }).tree))).toEqual(["talk-1"]);
  });

  it("accepts a talk with a Marp deck instead of a PDF", () => {
    expect(v004(treeOf({ "course.md": GOOD, "talk-1/talk.md": GOOD, "talk-1/talk.marp": "---\nmarp: true\n---\n" }).tree)).toEqual([]);
  });

  it("fires on a lab with no numbered steps", () => {
    expect(paths(v004(treeOf({ "course.md": GOOD, "book-a/notes.md": GOOD }).tree))).toEqual(["book-a"]);
  });

  it("accepts a lab whose steps are numbered", () => {
    expect(v004(treeOf({ "course.md": GOOD, "book-a/00.Objectives.md": GOOD, "book-a/01.Setup.md": GOOD }).tree)).toEqual([]);
  });

  it("fires on an archive with no zip", () => {
    expect(paths(v004(treeOf({ "course.md": GOOD, "archive-1/archive.md": GOOD }).tree))).toEqual(["archive-1"]);
  });
});

describe("V005 — a link says where to", () => {
  it("fires when the weburl file is missing", () => {
    expect(paths(v005(treeOf({ "course.md": GOOD, "web-1/web.md": GOOD }).tree))).toEqual(["web-1"]);
  });

  it("fires when the weburl file is empty, which is the one you cannot see", () => {
    expect(paths(v005(treeOf({ "course.md": GOOD, "web-1/web.md": GOOD, "web-1/weburl": "" }).tree))).toEqual(["web-1/weburl"]);
  });

  it("stays quiet when it holds an address", () => {
    expect(v005(treeOf({ "course.md": GOOD, "web-1/web.md": GOOD, "web-1/weburl": "https://tutors.dev\n" }).tree)).toEqual([]);
  });

  it("checks githubid for a github link", () => {
    expect(paths(v005(treeOf({ "course.md": GOOD, "github-1/github.md": GOOD }).tree))).toEqual(["github-1"]);
  });
});

describe("V007 — names that survive a URL", () => {
  it("fires on a folder with a capital and a space, and suggests a slug", () => {
    const findings = v007(treeOf({ "course.md": GOOD, "note-Week 1/note.md": GOOD }).tree);

    expect(paths(findings)).toEqual(["note-Week 1"]);
    expect(findings[0]!.suggestedName).toBe("note-week-1");
  });

  it("fires on a file name with a space", () => {
    expect(paths(v007(treeOf({ "course.md": GOOD, "talk-1/Week 1 Slides.pdf": "x", "talk-1/talk.md": GOOD }).tree))).toEqual(["talk-1/Week 1 Slides.pdf"]);
  });

  it("stays quiet on lower-case hyphenated names", () => {
    expect(v007(treeOf({ "course.md": GOOD, "topic-01/topic.md": GOOD }).tree)).toEqual([]);
  });
});

describe("V008 — a card's descriptor has a title on its first line", () => {
  it("fires when the file opens with a blank line", () => {
    const { tree, read } = treeOf({ "course.md": GOOD, "note-1/note.md": "\n\nSome prose, and no title.\n" });

    expect(paths(v008(tree, read))).toEqual(["note-1/note.md"]);
  });

  it("reads past front matter, and past the blank line after it", () => {
    const { tree, read } = treeOf({ "course.md": GOOD, "note-1/note.md": "---\nicon:\n  type: mdi:web\n---\n\n# A title\n\nSummary.\n" });

    expect(v008(tree, read)).toEqual([]);
  });

  it("ignores content markdown, which has no card to put a title on", () => {
    const { tree, read } = treeOf({ "course.md": GOOD, "note-1/note.md": GOOD, "note-1/zz-appendix.md": "\n\nno title here\n" });

    expect(v008(tree, read)).toEqual([]);
  });
});

describe("V012 — an empty composite builds an empty page", () => {
  it("fires on a topic holding nothing", () => {
    expect(paths(v012(treeOf({ "course.md": GOOD, "topic-01/topic.md": GOOD }).tree))).toEqual(["topic-01"]);
  });

  it("stays quiet on a topic holding a learning object", () => {
    expect(v012(treeOf({ "course.md": GOOD, "topic-01/topic.md": GOOD, "topic-01/note-1/note.md": GOOD }).tree)).toEqual([]);
  });

  it("is information, not an error — an empty topic still builds", () => {
    expect(v012(treeOf({ "course.md": GOOD, "topic-01/topic.md": GOOD }).tree)[0]!.severity).toBe("info");
  });
});

describe("V013 and V014 � a quiz reads as the reader shows it", () => {
  const QUIZ = (block: string) => `# Quiz\n\n\`\`\`quiz\n${block}\n\`\`\`\n`;
  const GOOD_QUESTION = "question: Two plus two?\noptions:\n  - 3\n  - 4\ncorrect: 1";
  const check = (files: Record<string, string>) => {
    const { tree, read } = treeOf({ "course.md": GOOD, "topic-01/topic.md": GOOD, ...files });
    return v013v014(tree, read);
  };

  it("stays quiet on a quiz whose every question the reader shows", () => {
    expect(check({ "topic-01/quiz-1/quiz.md": QUIZ(GOOD_QUESTION) })).toEqual([]);
  });

  it("fires V013 on a quiz with no .md file", () => {
    expect(check({ "topic-01/quiz-1/notes.txt": "x" }).map((f) => [f.rule, f.path])).toEqual([["V013", "topic-01/quiz-1"]]);
  });

  it("fires V013 on a quiz with no quiz block", () => {
    expect(check({ "topic-01/quiz-1/quiz.md": "# Quiz\n\nNo questions here.\n" }).map((f) => f.rule)).toEqual(["V013"]);
  });

  it("fires V013 on each question the reader would drop, and says why", () => {
    const findings = check({ "topic-01/quiz-1/quiz.md": QUIZ(`${GOOD_QUESTION}\n---\nquestion: One answer only?\noptions:\n  - yes\ncorrect: 0\n---\nquestion: Out of range?\noptions:\n  - a\n  - b\ncorrect: 2`) });
    expect(findings.map((f) => f.rule)).toEqual(["V013", "V013"]);
    expect(findings[0]!.message).toContain("Question 2");
    expect(findings[0]!.message).toContain("at least two");
    expect(findings[1]!.message).toContain("numbered 0 to 1");
    expect(findings.every((f) => f.severity === "error")).toBe(true);
  });

  it("fires V014, a warning, on a second quiz block the reader ignores", () => {
    const findings = check({ "topic-01/quiz-1/quiz.md": QUIZ(GOOD_QUESTION) + "\n\`\`\`quiz\n" + GOOD_QUESTION + "\n\`\`\`\n" });
    expect(findings.map((f) => [f.rule, f.severity])).toEqual([["V014", "warn"]]);
  });

  it("stays quiet on the minimal course's quiz, code block and all", () => {
    const dir = fileURLToPath(new URL("../fixtures/minimal-course", import.meta.url));
    const tree = buildCourseTree(dir);
    expect(v013v014(tree, (relative) => fs.readFileSync(path.join(dir, relative), "utf8"))).toEqual([]);
  });
});
