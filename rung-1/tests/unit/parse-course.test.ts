/**
 * The authoring half on its own: a folder of markdown becomes a Course, with no HTML anywhere
 * in sight. This test imports from `authoring/` only — if it ever needed something from
 * `reading/`, the architecture would be wrong.
 *
 * `minimal-course` is shaped like a real course: plain folder names (`topic-01`, `unit-1`,
 * `book-a`, `talk-1-intro`), composites whose markdown file can be called anything, and a lab
 * as a numbered sequence.
 */
import { describe, expect, it } from "vitest";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCourse } from "../../src/course/generator/authoring.ts";
import type { Composite, Lo } from "../../src/course/model/index.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const minimal = path.join(here, "..", "fixtures", "minimal-course");

const kids = (lo: Lo): Lo[] => (lo as Composite).los;
const kid = (lo: Lo, id: string): Lo => {
  const found = kids(lo).find((k) => k.id === id);
  if (!found) throw new Error(`no child "${id}" of "${lo.id}"`);
  return found;
};

describe("parseCourse", () => {
  it("takes the course title from the heading in course.md", () => {
    const [course] = parseCourse(minimal, true);
    expect(course.title.trim()).toBe("Minimal Course");
  });

  it("finds both topics, in folder order", () => {
    const [course] = parseCourse(minimal, true);
    expect(kids(course).map((t) => t.id)).toEqual(["topic-01", "topic-02"]);
  });

  it("titles a composite from its markdown file, whatever that file is called", () => {
    const [course] = parseCourse(minimal, true);
    // The unit's content lives in main-lesson.md, not in unit.md. Only the folder name decides
    // that this is a unit.
    const unit = kid(kid(course, "topic-01"), "unit-1");
    expect(unit.type).toBe("unit");
    expect(unit.title.trim()).toBe("Main Lesson");
  });

  it("types each learning object from its folder name", () => {
    const [course] = parseCourse(minimal, true);
    const unit1 = kid(kid(course, "topic-01"), "unit-1");
    const unit2 = kid(kid(course, "topic-01"), "unit-2");
    // book-a becomes a lab: the one case where the folder prefix and the kind differ.
    expect(kids(unit1).map((lo) => lo.type).sort()).toEqual(["lab", "talk"]);
    expect(kids(unit2).map((lo) => lo.type).sort()).toEqual(["note", "web"]);
  });

  it("reads a lab as an ordered sequence of steps", () => {
    const [course] = parseCourse(minimal, true);
    const lab = kid(kid(kid(course, "topic-01"), "unit-1"), "book-a");
    expect(lab.type).toBe("lab");
    // The leading number orders the step; the rest of the file name titles it.
    expect(kids(lab).map((s) => s.id)).toEqual(["Lab-01", "01", "02", "Exercises"]);
  });

  it("reads properties.yaml into the course", () => {
    const [course] = parseCourse(minimal, true);
    expect(course.properties?.credits).toBe("The Tutors ladder");
  });
});
