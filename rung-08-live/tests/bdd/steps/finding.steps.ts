/**
 * Binds tests/bdd/features/finding.feature.
 *
 * As in navigation.steps.ts, a link is checked by following it: the href the rendered page
 * carries is loaded through the reader's own route `load` (tests/support/reader.ts), and the
 * object that comes back must be the object the link was drawn for.
 *
 * The course navigation and the search page read SvelteKit's `page`, which the component project
 * replaces with a plain object (tests/support/sveltekit-app.ts); a step sets its URL before it
 * renders, as the router would.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import type { Course, Lo } from "@tutors/model";
import { currentCourse, currentLo } from "@tutors/runes";
import { themeService } from "@tutors/themes";
import { revealMatches } from "@tutors/ui-navigators/search/resource-search";
import CourseNavigation from "../../../src/ui/navigation/src/CourseNavigation.svelte";
import Calendar from "../../../src/ui/navigation/src/Calendar.svelte";
import CourseReaderLayout from "../../../src/apps/reader/src/routes/(course-reader)/+layout.svelte";
import SearchPage from "../../../src/apps/reader/src/routes/(course-reader)/search/[courseid]/+page.svelte";
import { page } from "../../support/sveltekit-app.ts";
import { everyLo, forgetCourses, open, publish, READER, type Publication } from "../../support/reader.ts";

const feature = await loadFeature("tests/bdd/features/finding.feature");

const AT_ROOT = { document: "https://scenario-course.netlify.app/tutors.json", home: "/course/scenario-course.netlify.app" };
// A course below a path: its id is `scenario.example%2Fcourses%2Fdemo`, one route segment.
const BELOW_A_PATH = { document: "https://scenario.example/courses/demo/tutors.json", home: "/course/scenario.example%2Fcourses%2Fdemo" };

describeFeature(feature, ({ AfterEachScenario, Rule }) => {
  let publication: Publication;
  let course: Course;
  let home: string;
  let container: HTMLElement;
  let calendar: HTMLElement | null;
  let originalIcon: string;

  AfterEachScenario(() => {
    cleanup();
    forgetCourses();
    vi.useRealTimers();
    currentCourse.value = null as never;
    currentLo.value = null as never;
    page.url = new URL(`${READER}/`);
  });

  const givenPublished = async (fixture: string, where = AT_ROOT) => {
    forgetCourses();
    publication = await publish(fixture, where.document);
    home = where.home;
    course = (await open(home, publication)).lo as Course;
    currentCourse.value = course;
    currentLo.value = course;
  };

  const drawNavigationAndCalendar = () => {
    page.url = new URL(`${READER}${home}`);
    container = render(CourseNavigation).container;
    calendar = course.courseCalendar ? render(Calendar, { props: { calendar: course.courseCalendar } }).container : null;
  };

  const search = async (words: string) => {
    const id = home.split("/").pop()!;
    page.url = new URL(`${READER}/search/${id}${words ? `?q=${encodeURIComponent(words)}` : ""}`);
    const opened = await open(page.url.pathname + page.url.search, publication);
    container = render(SearchPage as never, { props: { data: { course: opened.lo } } as never }).container;
  };

  const resultLinks = () => [...container.querySelectorAll<HTMLAnchorElement>('.search-results [data-testid="card"] a.resource-link')];

  Rule("While a course has a calendar, the reader shall offer it from the course navigation, drawn from the course's calendar.yaml with the current week marked.", ({ RuleScenario }) => {
    RuleScenario("the demo course's calendar, in its second week", ({ Given, When, Then, And }) => {
      Given('today is "2026-09-16"', () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date("2026-09-16T10:00:00Z"));
      });
      And('a published "demo-course" course', () => givenPublished("demo-course"));
      When("the reader draws the course navigation and the calendar", drawNavigationAndCalendar);
      Then('the course navigation shall offer the calendar as "This week · Topic with no Units"', () => {
        expect(within(container).getByText("This week · Topic with no Units")).toBeInTheDocument();
      });
      And('the calendar shall list 4 weeks, the first "Topics with units, and units with topics"', () => {
        const rows = calendar!.querySelectorAll("tbody tr");
        expect(rows).toHaveLength(4);
        expect(rows[0]!.textContent).toContain("Topics with units, and units with topics");
      });
      And('only the week starting "2026-09-14" shall be marked as the current week', () => {
        const current = calendar!.querySelectorAll('tbody tr[aria-current="date"]');
        expect(current).toHaveLength(1);
        expect(current[0]!.querySelector("time")!.getAttribute("datetime")).toMatch(/^2026-09-14/);
      });
      And('that week shall show the assessment "First assignment" at "20%"', () => {
        const current = calendar!.querySelector('tbody tr[aria-current="date"]')!;
        expect(current.textContent).toContain("First assignment");
        expect(current.textContent).toContain("20%");
      });
    });
    RuleScenario("a course with no calendar", ({ Given, When, Then, And }) => {
      Given('today is "2026-09-16"', () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date("2026-09-16T10:00:00Z"));
      });
      And('a published "minimal-course" course', () => givenPublished("minimal-course"));
      When("the reader draws the course navigation and the calendar", drawNavigationAndCalendar);
      Then("the course navigation shall offer no calendar", () => {
        expect(course.courseCalendar).toBeUndefined();
        expect(container.querySelector('[data-tour="calendar"]')).toBeNull();
        expect(within(container).queryByText(/Calendar/)).toBeNull();
      });
    });
  });

  Rule("When a course becomes current, the reader shall draw that course's companions with the icons its properties name.", ({ RuleScenario }) => {
    RuleScenario("the tutors companion's own icon", ({ Given, When, Then, And }) => {
      Given('a published "minimal-course" course', async () => {
        await givenPublished("minimal-course");
        currentCourse.value = null as never;
      });
      And('the theme\'s own icon for "tutors"', () => {
        originalIcon = themeService.getIcon("tutors").type;
        expect(originalIcon).not.toBe("mdi:school");
      });
      When("the course becomes current in the reader", () => {
        page.url = new URL(`${READER}${home}`);
        const children = createRawSnippet(() => ({ render: () => "<p>page</p>" }));
        currentCourse.value = course;
        container = render(CourseReaderLayout, { props: { children } }).container;
      });
      Then('the icon for "tutors" shall be "mdi:school"', () => {
        expect(themeService.getIcon("tutors").type).toBe("mdi:school");
        // Put the theme's own icon back, so no later test inherits this course's.
        themeService.addIcon("tutors", { type: originalIcon, color: themeService.getIcon("tutors").color });
      });
      And('the course navigation shall link the companion "The Tutors site"', () => {
        expect(within(container).getAllByRole("link", { name: /The Tutors site/ }).length).toBeGreaterThan(0);
      });
    });
  });

  Rule("When a reader searches for words, the reader shall list each learning object that contains them, and each result shall open that object in the same course with the words to highlight.", ({ RuleScenario }) => {
    RuleScenario('searching the demo course for "lecture"', ({ Given, When, Then, And }) => {
      Given('a published "demo-course" course below a path', () => givenPublished("demo-course", BELOW_A_PATH));
      When('a reader searches it for "lecture"', () => search("lecture"));
      Then('the results shall include every talk titled "Lecture"', () => {
        const talks = everyLo(course).filter((lo) => lo.type === "talk" && !lo.hide && /Lecture/.test(lo.title));
        expect(talks.length).toBeGreaterThan(1);
        const titles = resultLinks().map((a) => a.querySelector("h3")?.textContent);
        for (const talk of talks) expect(titles).toContain(talk.title);
      });
      And('every result shall contain "lecture" in its title or its text', () => {
        const status = screen.getByRole("status");
        expect(status.textContent).toContain(String(resultLinks().length));
        for (const card of container.querySelectorAll('.search-results [data-testid="card"]')) {
          expect(card.textContent!.toLowerCase()).toContain("lecture");
        }
      });
      And('every result shall link into the same course with "highlight=lecture"', () => {
        const id = home.split("/").pop()!;
        expect(resultLinks().length).toBeGreaterThan(0);
        for (const link of resultLinks()) {
          const href = link.getAttribute("href")!;
          expect(href.split("/")[2], href).toBe(id);
          expect(new URL(href, READER).searchParams.get("highlight"), href).toBe("lecture");
        }
      });
      And("every result's link shall open that result's own learning object", async () => {
        const byTitle = new Map(everyLo(course).map((lo) => [lo.title, lo] as [string, Lo]));
        for (const link of resultLinks()) {
          const opened = await open(link.getAttribute("href")!, publication);
          expect(opened.lo, link.getAttribute("href")!).toBe(byTitle.get(link.querySelector("h3")!.textContent!));
        }
      });
      And("the words shall be highlighted on a page opened from a result", () => {
        // What the course-reader layout does with `?highlight=` once the page has rendered. The
        // highlight is a CSS Custom Highlight, which happy-dom lacks, so the registry is stood in
        // for here; the browser test reads the real one.
        const registry = new Map<string, { ranges: Range[] }>();
        vi.stubGlobal("CSS", { highlights: registry });
        vi.stubGlobal("Highlight", class { ranges: Range[]; constructor(...ranges: Range[]) { this.ranges = ranges; } });
        const main = document.createElement("main");
        main.innerHTML = "<h2>Lecture 1</h2><p>A talk is markdown, a PDF and a card picture, like every lecture.</p>";
        document.body.append(main);
        // revealMatches highlights again as the page settles, on timers up to 1.7 seconds away; they are
        // run here, so none fires after the test has torn its page down.
        vi.useFakeTimers({ toFake: ["setTimeout"] });
        try {
          revealMatches(main, "lecture", "auto");
          expect(registry.get("search")?.ranges.map((range) => range.toString())).toEqual(["Lecture", "lecture"]);
          vi.runAllTimers();
          expect(registry.get("search")?.ranges.map((range) => range.toString())).toEqual(["Lecture", "lecture"]);
        } finally {
          vi.useRealTimers();
        }
        main.remove();
        vi.unstubAllGlobals();
      });
    });
  });

  Rule("The reader shall link each of a course's walls from its search page.", ({ RuleScenario }) => {
    RuleScenario("the walls of the demo course", ({ Given, When, Then, And }) => {
      Given('a published "demo-course" course below a path', () => givenPublished("demo-course", BELOW_A_PATH));
      When("a reader opens its search page", () => search(""));
      Then('the page shall link a wall for each of "talk, note, lab"', () => {
        const walls = [...container.querySelectorAll<HTMLAnchorElement>(".resource-walls a")].map((a) => a.getAttribute("href")!.split("/")[2]);
        for (const kind of ["talk", "note", "lab"]) expect(walls).toContain(kind);
        // And no wall for a kind the course has none of.
        const kinds = new Set(everyLo(course).filter((lo) => !lo.hide).map((lo) => lo.type));
        for (const kind of walls) expect(kinds).toContain(kind);
      });
      And("each wall link shall open a wall of that kind of learning object, in the same course", async () => {
        const links = [...container.querySelectorAll<HTMLAnchorElement>(".resource-walls a")];
        expect(links.length).toBeGreaterThan(2);
        for (const link of links) {
          const href = link.getAttribute("href")!;
          const [, , kind, id] = href.split("/");
          expect(id).toBe(home.split("/").pop());
          const opened = await open(href, publication);
          expect(opened.lo).toBe(course);
          expect(opened.los!.length, href).toBeGreaterThan(0);
          for (const lo of opened.los!) expect(lo.type, href).toBe(kind);
        }
      });
    });
  });
});
