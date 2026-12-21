/**
 * The reader's pieces, one at a time, against a built fixture.
 *
 * The Rules in navigation.feature follow every card in both fixtures; these tests pin down the
 * individual behaviours those walks depend on, so a failure names the part that broke: what a
 * card links to, how a lab moves between steps, what the breadcrumbs offer.
 */
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/svelte";
import CoursePage from "../../src/apps/reader/src/routes/(course-reader)/course/[courseid]/+page.svelte";
import TopicPage from "../../src/apps/reader/src/routes/(course-reader)/topic/[courseid]/[...loid]/+page.svelte";
import LabPage from "../../src/apps/reader/src/routes/(course-reader)/lab/[courseid]/[...loid]/+page.svelte";
import type { Lo } from "@tutors/model";
import { visited } from "../support/sveltekit-app.ts";
import { forgetCourses, open, publish } from "../support/reader.ts";

const DOCUMENT = "https://scenario-course.netlify.app/tutors.json";

afterEach(() => {
  cleanup();
  forgetCourses();
});

const minimal = () => publish("minimal-course", DOCUMENT);

describe("cards", () => {
  test("every card on the course home is a link to its topic's page", async () => {
    const home = await open("/course/scenario-course", await minimal());
    render(CoursePage as never, { props: { data: { course: home.lo, lo: home.lo } } as never });
    const links = screen.getAllByTestId("card").map((card) => card.querySelector("a.resource-link")?.getAttribute("href"));
    expect(links).toEqual(["/topic/scenario-course/topic-01", "/topic/scenario-course/topic-02", "/topic/scenario-course/topic-03"]);
  });

  test("a web card opens the site in a new tab; a reader card stays in this one", async () => {
    const topic = await open("/topic/scenario-course/topic-01", await minimal());
    render(TopicPage as never, { props: { data: { topic: topic.lo } } as never });
    const web = screen.getByRole("link", { name: /Web Site 1/ });
    expect(web).toHaveAttribute("href", "https://tutors.dev");
    expect(web).toHaveAttribute("target", "_blank");
    expect(web).toHaveAttribute("rel", "noopener noreferrer");
    const lab = screen.getByRole("link", { name: /Lab-01/ });
    expect(lab).toHaveAttribute("href", "/lab/scenario-course/topic-01/unit-1/book-a");
    expect(lab).not.toHaveAttribute("target");
  });

  test("a hidden learning object gets no card", async () => {
    const publication = await minimal();
    const topic = await open("/topic/scenario-course/topic-01", publication);
    const childrenOf = (lo: Lo) => (lo as unknown as { los: Lo[] }).los;
    const note = childrenOf(childrenOf(topic.lo).find((unit) => unit.id === "unit-2")!).find((lo) => lo.id === "note-1")!;
    note.hide = true;
    render(TopicPage as never, { props: { data: { topic: topic.lo } } as never });
    expect(screen.getByTestId("deck")).not.toHaveTextContent("Note 1");
    expect(screen.getByTestId("deck")).toHaveTextContent("Web Site 1");
  });
});

describe("the lab", () => {
  test("opens on its first step, with a next link and no previous one", async () => {
    const lab = await open("/lab/scenario-course/topic-01/unit-1/book-a", await minimal());
    render(LabPage as never, { props: { data: { lab: lab.lab } } as never });
    expect(screen.getByRole("link", { name: /Next/ })).toHaveAttribute("href", `/lab/scenario-course/topic-01/unit-1/book-a/${lab.lab!.steps[1]}`);
    expect(screen.queryByRole("link", { name: /Previous/ })).toBeNull();
    expect(screen.getByText("Steps · 1 / 4")).toBeInTheDocument();
  });

  test("a step's own URL opens that step, with links either side", async () => {
    const publication = await minimal();
    const first = await open("/lab/scenario-course/topic-01/unit-1/book-a", publication);
    const second = await open(`/lab/scenario-course/topic-01/unit-1/book-a/${first.lab!.steps[1]}`, publication);
    render(LabPage as never, { props: { data: { lab: second.lab } } as never });
    expect(screen.getByRole("link", { name: /Previous/ })).toHaveAttribute("href", `/lab/scenario-course/topic-01/unit-1/book-a/${first.lab!.steps[0]}`);
    expect(screen.getByRole("link", { name: /Next/ })).toHaveAttribute("href", `/lab/scenario-course/topic-01/unit-1/book-a/${first.lab!.steps[2]}`);
    expect(screen.getByText("Steps · 2 / 4")).toBeInTheDocument();
  });

  test("lists every step, marks the current one, and moves with the arrow keys", async () => {
    const lab = await open("/lab/scenario-course/topic-01/unit-1/book-a", await minimal());
    render(LabPage as never, { props: { data: { lab: lab.lab } } as never });
    const steps = within(screen.getByRole("navigation", { name: "Steps" })).getAllByRole("link");
    expect(steps).toHaveLength(4);
    expect(steps[0]).toHaveAttribute("aria-current", "step");
    visited.length = 0;
    await fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(visited).toEqual([`/lab/scenario-course/topic-01/unit-1/book-a/${lab.lab!.steps[1]}`]);
  });
});

describe("breadcrumbs", () => {
  test("lead back through the unit and topic to the course, ending at the current page", async () => {
    const lab = await open("/lab/scenario-course/topic-01/unit-1/book-a", await minimal());
    render(LabPage as never, { props: { data: { lab: lab.lab } } as never });
    const crumbs = within(screen.getByRole("navigation", { name: "Breadcrumbs" }));
    expect(crumbs.getByRole("link", { name: "Minimal Course" })).toHaveAttribute("href", "/course/scenario-course");
    expect(crumbs.getByRole("link", { name: "Simple Units" })).toHaveAttribute("href", "/topic/scenario-course/topic-01");
    // A unit's crumb is its topic's route: the unit has no page, and Rule 0018 says where it lands.
    expect(crumbs.getByRole("link", { name: "Main Lesson" })).toHaveAttribute("href", "/topic/scenario-course/topic-01");
    expect(crumbs.getByText("Lab-01")).toHaveAttribute("aria-current", "page");
  });
});
