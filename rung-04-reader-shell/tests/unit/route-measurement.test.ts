/**
 * The measurement the first version of this rung made, kept after the restructure.
 *
 * `lo.route` is not unique: 12 pages and 10 distinct routes in the minimal course, 25 and
 * 19 in the demo course. A `unit` contributes no path segment of its own and inherits its
 * parent topic's route; `loIndex` is a Map keyed by route, so pages are silently lost;
 * a `github` object's route is a repository id and not a route at all.
 *
 * The previous reader measured this from its own `everyRoute` helper. The restructured
 * reader has no navigation yet (that is rung 5, which must design around this defect), so
 * the measurement now walks a built `tutors.json` directly, decorated the way the reader
 * decorates it (the raw file's routes still carry the `{{COURSEURL}}` hole and differ):
 * the course root itself plus every learning object below it, lab steps excluded — the
 * same set of pages either reader would offer. Counting the root is what makes the
 * minimal course 12 pages rather than 11, and its route is distinct there; in the demo
 * course three root units share the root's own route, which is the defect in miniature.
 *
 * The day somebody fixes this upstream those two numbers become equal, this test fails,
 * and a person reads the diff. There is no fix on this rung: changing `route` changes the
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

describe("lo.route is not unique (measured, rung 5 designs around it)", () => {
  test.each([
    { fixture: "minimal-course", pages: 12, distinct: 10 },
    { fixture: "demo-course", pages: 25, distinct: 19 }
  ])("$fixture has $pages pages and only $distinct distinct routes", async ({ fixture, pages, distinct }) => {
    const course = (await tutorsJsonOf(fixture)) as unknown as Course;
    decorateCourseTree(course, "course", "");
    const routes = pageRoutes(course);
    expect(routes).toHaveLength(pages);
    expect(new Set(routes).size).toBe(distinct);
  });
});
