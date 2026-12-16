/**
 * The measurement the first version of this rung made, kept after the restructure.
 *
 * `lo.route` is not unique: 16 pages and 14 distinct routes in the minimal course, 28 and
 * 22 in the demo course (25 and 19 until rung 5 added a panel talk, a panel note and a
 * podcast, each with a route of its own; the minimal course had 12 and 10 until rung 8 added a
 * topic holding a quiz, a notebook and a whiteboard, each with a route of its own). A `unit` contributes no path segment of its own
 * and inherits its parent topic's route; `loIndex` is a Map keyed by route, so pages are silently lost;
 * a `github` object's route is a repository id and not a route at all.
 *
 * The measurement walks a built `tutors.json` directly, decorated the way the reader
 * decorates it (the raw file's routes still carry the `{{COURSEURL}}` hole and differ):
 * the course root itself plus every learning object below it, lab steps excluded — the
 * same set of pages either reader would offer. Counting the root is what makes the
 * minimal course 16 pages rather than 15, and its route is distinct there; in the demo
 * course three root units share the root's own route, which is the defect in miniature.
 *
 * Rung 5's reader lives with it rather than fixing it: topics are found in an index of their
 * own, so a unit never hides its topic, and navigation.feature (Rule 0018) proves it.
 *
 * The day somebody fixes this upstream those two numbers become equal, this test fails,
 * and a person reads the diff. There is no fix on the ladder: changing `route` changes the
 * published contract, every generated site's URLs and the real reader's deep links.
 */
import { describe, expect, test } from "vitest";
import { decorateCourseTree, type Course, type Lo } from "@tutors/model";
import { tutorsJsonOf } from "../support/built.ts";

function pageRoutes(root: Course): string[] {
  const routes: string[] = [root.route];
  const visit = (node: Lo) => {
    for (const child of ((node as { los?: Lo[] }).los ?? [])) {
      if (child.type === "step") continue;
      routes.push(child.route);
      visit(child);
    }
  };
  visit(root);
  return routes;
}

describe("lo.route is not unique (measured; rung 5's reader designs around it)", () => {
  test.each([
    { fixture: "minimal-course", pages: 16, distinct: 14 },
    { fixture: "demo-course", pages: 28, distinct: 22 }
  ])("$fixture has $pages pages and only $distinct distinct routes", async ({ fixture, pages, distinct }) => {
    const course = (await tutorsJsonOf(fixture)) as unknown as Course;
    decorateCourseTree(course, "course", "");
    const routes = pageRoutes(course);
    expect(routes).toHaveLength(pages);
    expect(new Set(routes).size).toBe(distinct);
  });
});
