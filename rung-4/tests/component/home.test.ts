import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import type { Course, Lo } from "@tutors/model";
import { decorateCourseTree } from "@tutors/model";
import { setCourseAssetBase } from "@tutors/course";
import Composite from "../../src/ui/components/src/learning-objects/structure/Composite.svelte";

afterEach(cleanup);

/**
 * A learning object as tutors.json would carry it. `route` is required by the contract, and
 * `decorateCourseTree` relies on it, so the stand-in has one too: the same `{{COURSEURL}}`
 * hole the generator writes.
 */
const lo = (partial: Partial<Lo> & { los?: Lo[] }): Lo => ({
  type: "topic", id: partial.id ?? "x", title: partial.title ?? "Untitled", summary: "", img: "",
  route: `/${partial.type ?? "topic"}/{{COURSEURL}}/${partial.id ?? "x"}`,
  hide: false, los: [], ...partial
}) as Lo;

const courseWith = (los: Lo[]): Course => {
  const course = {
    type: "course", id: "course", title: "A Course", summary: "What this course is about.",
    img: "https://{{COURSEURL}}/course.png", hide: false, los, properties: {}
  } as unknown as Course;
  setCourseAssetBase("https://course.example/tutors.json");
  decorateCourseTree(course, "course", "course.example");
  return course;
};

describe("the course home Composite", () => {
  test("renders the course summary, visible cards, and unit panels from the course object", () => {
    const course = courseWith([
      lo({ id: "topic-1", title: "First Topic", img: "https://{{COURSEURL}}/topic-1.png" }),
      lo({ id: "unit-1", type: "unit", title: "A Unit", los: [lo({ id: "topic-in-unit", title: "Topic In Unit" }), lo({ id: "hidden", title: "Hidden Topic", hide: true })] }),
      lo({ id: "topic-2", title: "Second Topic" })
    ]);
    render(Composite, { composite: course });
    expect(screen.getByRole("heading", { level: 2, name: "A Course" })).toBeVisible();
    expect(screen.getByTestId("course-summary")).toHaveTextContent("What this course is about.");
    expect(screen.getByTestId("unit-panel")).toHaveTextContent("A Unit");
    expect(screen.getAllByTestId("card")).toHaveLength(3);
    expect(screen.getByTestId("deck")).not.toHaveTextContent("Hidden Topic");
  });

  test("keeps cards non-navigable on the home-only rung", () => {
    render(Composite, { composite: courseWith([lo({ id: "topic-1", title: "First Topic" })]) });
    expect(screen.getByTestId("card").tagName).toBe("ARTICLE");
    expect(screen.getByTestId("deck").querySelectorAll("a")).toHaveLength(0);
  });

  test("resolves course artwork against the loaded course origin", () => {
    render(Composite, { composite: courseWith([lo({ id: "topic-1", title: "Pictured", img: "https://{{COURSEURL}}/topic-1.png" })]) });
    expect(screen.getByTestId("card").querySelector("img")?.getAttribute("src")).toBe("https://course.example/topic-1.png");
  });
});
