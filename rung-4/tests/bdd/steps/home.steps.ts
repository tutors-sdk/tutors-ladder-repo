import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import Composite from "../../../src/ui/components/src/learning-objects/structure/Composite.svelte";
import { load as loadCoursePage } from "../../../src/apps/reader/src/routes/(course-reader)/course/[courseid]/+page.ts";
import { courseService } from "@tutors/course/course/services/course.svelte";
import { tutorsJsonOf } from "../../support/built.ts";

const feature = await loadFeature("tests/bdd/features/home.feature");

describeFeature(feature, ({ AfterEachScenario, Rule }) => {
  let document_: unknown = null;
  let fetches = 0;
  let fetcher: typeof fetch;
  let loadError: unknown;

  AfterEachScenario(() => {
    cleanup();
    courseService.courses.clear();
  });

  const givenPublished = async (fixture: string) => {
    fetches = 0;
    loadError = undefined;
    document_ = await tutorsJsonOf(fixture);
    fetcher = vi.fn(async () => {
      fetches += 1;
      return { ok: true, status: 200, statusText: "OK", url: "https://scenario-course.netlify.app/tutors.json", json: async () => document_ } as Response;
    });
  };

  const givenMissing = () => {
    fetches = 0;
    document_ = null;
    fetcher = vi.fn(async () => {
      fetches += 1;
      return { ok: false, status: 404, statusText: "Not Found", url: "https://scenario-course.netlify.app/tutors.json", json: async () => null } as Response;
    });
  };

  const open = async () => {
    try {
      const data = await loadCoursePage({
        params: { courseid: "scenario-course" },
        fetch: fetcher,
        url: new URL("https://reader.example/course/scenario-course")
      } as never);
      // PageLoad allows a load to return nothing; this one never does, and says so if it starts.
      if (!data) throw new Error("the course route's load returned no data");
      render(Composite, { composite: data.course });
    } catch (error) {
      loadError = error;
    }
  };

  Rule("When the reader starts, the reader shall fetch the course document once and render the course home page.", ({ RuleScenarioOutline }) => {
    RuleScenarioOutline("the home page of <course>", ({ Given, When, Then, And }, variables) => {
      Given('a published "<course>" course', () => givenPublished(variables.course));
      When("a reader opens the reader", () => open());
      Then("the reader shall have fetched the course document exactly once", () => expect(fetches).toBe(1));
      // Unit panels carry second-level headings too (demo-course has a unit at its root), so
      // the title is the first of them: the course introduction comes before the deck.
      And('the page shall be titled "<title>"', () => { expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent(variables.title); });
      And('the home page shall offer "<top>" among its cards and panels', () => { expect(screen.getByTestId("deck")).toHaveTextContent(variables.top); });
    });
  });

  Rule("If the course document cannot be fetched, then the course route shall reject the load and render no course content.", ({ RuleScenario }) => {
    RuleScenario("the document is not there", ({ Given, When, Then, And }) => {
      Given("a server with no course document", givenMissing);
      When("a reader opens the reader", () => open());
      Then('the course route shall reject with "404 Not Found"', () => expect(String(loadError)).toContain("404 Not Found"));
      And("no course content shall be rendered", () => expect(screen.queryByTestId("deck")).toBeNull());
    });
  });

  Rule("While a card is offered on the home page, the card shall carry its picture from the course's own origin.", ({ RuleScenarioOutline }) => {
    RuleScenarioOutline("the cards of <course> point at this origin", ({ Given, When, Then }, variables) => {
      Given('a published "<course>" course', () => givenPublished(variables.course));
      When("a reader opens the reader", () => open());
      Then("every card picture shall resolve to the course origin", () => {
        const srcs = screen.getAllByTestId("card").map((card) => card.querySelector("img")?.getAttribute("src")).filter((src): src is string => !!src);
        expect(srcs.length).toBeGreaterThan(0);
        for (const src of srcs) expect(src).toMatch(/^https:\/\/scenario-course\.netlify\.app\//);
      });
    });
  });
});
