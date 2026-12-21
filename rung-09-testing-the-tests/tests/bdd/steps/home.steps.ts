import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import { cleanup, render, screen } from "@testing-library/svelte";
import CoursePage from "../../../src/apps/reader/src/routes/(course-reader)/course/[courseid]/+page.svelte";
import MainNavigator from "../../../src/ui/navigation/src/MainNavigator.svelte";
import { forgetCourses, open, publish, type Publication } from "../../support/reader.ts";

const feature = await loadFeature("tests/bdd/features/home.feature");

const DOCUMENT = "https://scenario-course.netlify.app/tutors.json";

describeFeature(feature, ({ AfterEachScenario, Rule }) => {
  let publication: Publication;
  let loadError: unknown;

  AfterEachScenario(() => {
    cleanup();
    forgetCourses();
  });

  const givenPublished = async (fixture: string) => {
    forgetCourses();
    loadError = undefined;
    publication = await publish(fixture, DOCUMENT);
  };

  // A fetch that answers 404 to everything: the course is not where its id says.
  const givenMissing = () => givenPublished("minimal-course").then(() => {
    publication = { ...publication, fetch: (async (input: RequestInfo | URL) => {
      publication.fetched.push(String(input));
      return { ok: false, status: 404, statusText: "Not Found", url: String(input), text: async () => "" } as Response;
    }) as typeof fetch };
  });

  // The course route's load, then its page, under the top bar that names the course. The
  // layout's shell is SvelteKit's business; the two parts that say which course this is are not.
  const openReader = async () => {
    try {
      const opened = await open("/course/scenario-course", publication);
      render(MainNavigator);
      render(CoursePage as never, { props: { data: { course: opened.lo, lo: opened.lo } } as never });
    } catch (error) {
      loadError = error;
    }
  };

  Rule("When the reader starts, the reader shall fetch the course document once and render the course home page.", ({ RuleScenarioOutline }) => {
    RuleScenarioOutline("the home page of <course>", ({ Given, When, Then, And }, variables) => {
      Given('a published "<course>" course', () => givenPublished(variables.course));
      When("a reader opens the reader", () => openReader());
      Then("the reader shall have fetched the course document exactly once", () => expect(publication.fetched).toEqual([DOCUMENT]));
      And('the page shall be titled "<title>"', () => { expect(screen.getByTestId("title")).toHaveTextContent(variables.title); });
      And('the home page shall offer "<top>" among its cards and panels', () => { expect(screen.getByTestId("deck")).toHaveTextContent(variables.top); });
    });
  });

  Rule("If the course document cannot be fetched, then the reader shall reject the course route's load and render no course content.", ({ RuleScenario }) => {
    RuleScenario("the document is not there", ({ Given, When, Then, And }) => {
      Given("a server with no course document", givenMissing);
      When("a reader opens the reader", () => openReader());
      // The service's own error. In the app, hooks.client.ts turns it into SvelteKit's 404 page.
      Then('the course route shall reject with "status 404"', () => expect(String(loadError)).toContain("status 404"));
      And("no course content shall be rendered", () => expect(screen.queryByTestId("deck")).toBeNull());
    });
  });

  Rule("While a card is offered on the home page, the reader shall draw the card with its picture from the course's own origin.", ({ RuleScenarioOutline }) => {
    RuleScenarioOutline("the cards of <course> point at this origin", ({ Given, When, Then }, variables) => {
      Given('a published "<course>" course', () => givenPublished(variables.course));
      When("a reader opens the reader", () => openReader());
      Then("every card picture shall resolve to the course origin", () => {
        const srcs = screen.getAllByTestId("card").map((card) => card.querySelector("img")?.getAttribute("src")).filter((src): src is string => !!src);
        expect(srcs.length).toBeGreaterThan(0);
        for (const src of srcs) expect(src).toMatch(/^https:\/\/scenario-course\.netlify\.app\//);
      });
    });
  });
});
