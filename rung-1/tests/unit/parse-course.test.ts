/**
 * The authoring half on its own: a folder of markdown becomes a Course, with no HTML anywhere
 * in sight. This test imports from `authoring/` only — if it ever needed something from
 * `reading/`, the architecture would be wrong.
 */
import { describe, expect, it } from "vitest";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCourse } from "../../src/authoring/index.ts";
import type { Composite } from "../../src/format/model/index.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.join(here, "..", "fixtures", "course");

describe("parseCourse", () => {
  it("takes the course title from the heading in course.md", () => {
    const [course] = parseCourse(fixture, true);
    expect(course.title.trim()).toBe("Rung 1 Demo Course");
  });

  it("finds both topics, in folder order", () => {
    const [course] = parseCourse(fixture, true);
    const topics = course.los.filter((lo) => lo.type === "topic");
    expect(topics.map((t) => t.id)).toEqual(["topic-01-getting-started", "topic-02-going-further"]);
  });

  it("types each learning object from its folder name", () => {
    const [course] = parseCourse(fixture, true);
    const first = course.los[0] as Composite;
    const kinds = first.los.map((lo) => lo.type).sort();
    // book-first-steps becomes a lab: the one case where the folder prefix and the kind differ.
    expect(kinds).toEqual(["lab", "note", "talk"]);
  });

  it("reads properties.yaml into the course", () => {
    const [course] = parseCourse(fixture, true);
    expect(course.properties?.credits).toBe("The Tutors ladder");
  });
});
