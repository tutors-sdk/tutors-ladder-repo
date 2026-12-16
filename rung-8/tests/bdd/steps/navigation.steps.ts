/**
 * Binds tests/bdd/features/navigation.feature.
 *
 * Every step here goes through the reader's own route loads (`tests/support/reader.ts`) and
 * renders the reader's own page components, so "the card opens its own page" is checked the
 * only way that means anything: take the href the rendered card carries, load that URL, and
 * see whether the object that comes back is the very object the card was drawn for. Object
 * identity, not a matching title: the course service caches one decorated course, and a
 * lookup that finds a different object with the same name is exactly the defect these Rules
 * exist to catch.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import * as path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { cleanup, render } from "@testing-library/svelte";
import type { Lo, Talk } from "@tutors/model";
import { buildWebsite } from "@tutors/cli";
import CoursePage from "../../../src/apps/reader/src/routes/(course-reader)/course/[courseid]/+page.svelte";
import TopicPage from "../../../src/apps/reader/src/routes/(course-reader)/topic/[courseid]/[...loid]/+page.svelte";
import NotePage from "../../../src/apps/reader/src/routes/(course-reader)/note/[courseid]/[...loid]/+page.svelte";
import LabPage from "../../../src/apps/reader/src/routes/(course-reader)/lab/[courseid]/[...loid]/+page.svelte";
import { courseOf, filesUnder, tempCopyOf } from "../../support/courses.ts";
import { everyLo, forgetCourses, open, openFrontDoor, pageOf, publish, type Opened, type Publication } from "../../support/reader.ts";

const feature = await loadFeature("tests/bdd/features/navigation.feature");

const SCENARIO_DOCUMENT = "https://scenario-course.netlify.app/tutors.json";
const SCENARIO_HOME = "/course/scenario-course";

/** Kinds a reader never opens a page for: drawn in place, or linked out of the reader. */
const DRAWN_IN_PLACE = new Set(["unit", "side", "panelnote", "panelvideo", "paneltalk", "podcast"]);

/** The href a card for `lo` carries, as Card.svelte writes it. */
const cardHref = (lo: Lo) => (lo.type === "video" ? lo.video || lo.route : lo.route);

/** A rendered page: the object it shows, its DOM, and the hrefs of the cards on it. */
type Page = { opened: Opened; container: HTMLElement; cards: string[] };

function draw(opened: Opened): Page {
  const component = opened.kind === "course" ? CoursePage : TopicPage;
  const data = opened.kind === "course" ? { course: opened.lo, lo: opened.lo } : { topic: opened.lo };
  const { container } = render(component as never, { props: { data } as never });
  const cards = Array.from(container.querySelectorAll<HTMLAnchorElement>('[data-testid="card"] a.resource-link')).map((a) => a.getAttribute("href") ?? "");
  return { opened, container, cards };
}

/** Breadth first from the course home: draw each page, follow each card, draw each topic it reaches. */
async function followEveryCard(home: string, publication: Publication) {
  const pages = new Map<Lo, Page>();
  const arrivals = new Map<string, Opened>();
  const external: string[] = [];
  const queue: Opened[] = [await open(home, publication)];
  while (queue.length > 0) {
    const page = draw(queue.shift()!);
    pages.set(page.opened.lo, page);
    for (const href of page.cards) {
      if (!href.startsWith("/")) {
        external.push(href);
        continue;
      }
      if (arrivals.has(href)) continue;
      const arrived = await open(href, publication);
      arrivals.set(href, arrived);
      if (arrived.kind === "topic" && !pages.has(arrived.lo)) queue.push(arrived);
    }
  }
  return { pages, arrivals, external };
}

/** The folder a learning object came from, relative to the course: how the static generator names its page. */
const folderOf = (lo: Lo): string => {
  const ids: string[] = [];
  for (let node: Lo | undefined = lo; node && node.type !== "course"; node = node.parentLo) ids.unshift(node.id);
  return ids.join("/");
};

/** Kinds named in a Gherkin table's `kind` column. */
const kindsIn = (table: { kind: string }[]) => new Set(table.map((row) => row.kind));

describeFeature(feature, ({ AfterEachScenario, Rule }) => {
  let publication: Publication;
  let course: Lo;
  let followed: Awaited<ReturnType<typeof followEveryCard>>;

  AfterEachScenario(() => {
    cleanup();
    forgetCourses();
  });

  const givenPublished = async (fixture: string) => {
    forgetCourses();
    publication = await publish(fixture, SCENARIO_DOCUMENT);
    course = (await open(SCENARIO_HOME, publication)).lo;
  };

  Rule("When a reader follows a card, the reader shall open the page of that card's own learning object.", ({ RuleScenarioOutline }) => {
    RuleScenarioOutline("every card in <course>", ({ Given, When, Then, And }, variables) => {
      Given('a published "<course>" course', () => givenPublished(variables.course));
      When("a reader follows every card on every page of the course", async () => {
        followed = await followEveryCard(SCENARIO_HOME, publication);
      });
      Then("each card shall open the page of its own learning object", () => {
        // Every visible learning object that is not drawn in place has exactly one card, on the
        // page that holds it, and that card's href brings back the object itself.
        const carded = everyLo(course).filter((lo) => !lo.hide && !DRAWN_IN_PLACE.has(lo.type));
        expect(carded.length).toBeGreaterThan(0);
        for (const lo of carded) {
          const page = followed.pages.get(pageOf(lo));
          expect(page, `${lo.type} ${lo.id} has no page to be drawn on`).toBeDefined();
          const href = cardHref(lo);
          expect(page!.cards, `${lo.type} ${lo.id} has no card on ${pageOf(lo).id}`).toContain(href);
          if (!href.startsWith("/")) continue;
          expect(followed.arrivals.get(href)?.lo, `${href} opened something other than ${lo.type} ${lo.id}`).toBe(lo);
        }
      });
      And("every learning object without a page of its own shall be one of these", (_, table: { kind: string; why: string }[]) => {
        const allowed = kindsIn(table);
        const opened = new Set([...followed.arrivals.values()].map((arrival) => arrival.lo));
        for (const lo of everyLo(course).filter((each) => !each.hide && !opened.has(each))) {
          expect(allowed, `${lo.type} ${lo.id} has no page and no written reason`).toContain(lo.type);
          const page = followed.pages.get(pageOf(lo))!.container;
          switch (lo.type) {
            case "unit":
            case "side":
              expect([...page.querySelectorAll('[data-testid="unit-panel"]')].some((panel) => panel.textContent?.includes(lo.title))).toBe(true);
              break;
            case "panelvideo":
            case "podcast":
              expect(page.querySelector(`iframe[title="${lo.title}"]`), `${lo.id} is not drawn on ${pageOf(lo).id}`).not.toBeNull();
              break;
            case "paneltalk":
              expect(page.querySelector(`a[href="${(lo as Talk).pdf}"]`), `${lo.id} is not drawn on ${pageOf(lo).id}`).not.toBeNull();
              break;
            case "panelnote": {
              const text = new DOMParser().parseFromString(lo.contentHtml ?? "", "text/html").body.textContent?.trim().slice(0, 40) ?? "";
              expect(text).not.toBe("");
              expect(page.textContent).toContain(text);
              break;
            }
            case "github":
              // The githubid file as the author wrote it: a URL, or a bare repository id.
              expect(cardHref(lo)).toBe(lo.route);
              expect(cardHref(lo).startsWith("/")).toBe(false);
              break;
            default:
              // Its card links out of the reader: a web site, or a download from the course.
              expect(cardHref(lo)).toMatch(/^https?:\/\//);
          }
        }
      });
      And("every step of every lab shall open as that step of that lab", async () => {
        const labs = [...followed.arrivals.values()].filter((arrival) => arrival.kind === "lab");
        expect(labs.length).toBeGreaterThan(0);
        for (const { lab } of labs) {
          // Last step first: a step href the lab does not recognise leaves the previous step
          // showing, so walking backwards means a broken href can never pass by standing still.
          for (let index = lab!.steps.length - 1; index >= 0; index -= 1) {
            const step = await open(`${lab!.url}/${lab!.steps[index]}`, publication);
            expect(step.lab).toBe(lab);
            expect(step.lab!.index).toBe(index);
          }
        }
      });
    });
  });

  Rule("While a unit shares the route of the page that holds it, the reader shall open that page for the route and draw the unit inside it.", ({ RuleScenarioOutline }) => {
    let units: { unit: Lo; arrived: Opened }[] = [];
    RuleScenarioOutline("the units of <course>", ({ Given, When, Then, And }, variables) => {
      Given('a published "<course>" course', () => givenPublished(variables.course));
      When("a reader opens the route of every unit", async () => {
        units = [];
        for (const unit of everyLo(course).filter((lo) => lo.type === "unit" || lo.type === "side")) {
          units.push({ unit, arrived: await open(unit.route, publication) });
        }
        expect(units.length).toBeGreaterThan(0);
      });
      Then("each route shall open the page that holds the unit", () => {
        for (const { unit, arrived } of units) expect(arrived.lo, `${unit.route} did not open ${pageOf(unit).id}`).toBe(pageOf(unit));
      });
      And("that page shall draw the unit as a panel", () => {
        for (const { unit, arrived } of units) {
          const { container } = draw(arrived);
          const panels = [...container.querySelectorAll('[data-testid="unit-panel"]')];
          expect(panels.some((panel) => panel.textContent?.includes(unit.title)), `${unit.id} is not drawn on ${arrived.lo.id}`).toBe(true);
          cleanup();
        }
      });
    });
  });

  Rule("The reader shall offer a page for every page the static generator writes, except a learning object the reader draws in place.", ({ RuleScenarioOutline }) => {
    let staticPages = new Set<string>();
    let readerPages = new Map<string, Lo>();
    let onlyStatic: string[] = [];
    let onlyReader: Lo[] = [];
    let site = "";
    RuleScenarioOutline("<course> against its static site", ({ Given, When, Then, And }, variables) => {
      Given('a published "<course>" course', () => givenPublished(variables.course));
      And("the same course generated as a static site", async () => {
        const dir = tempCopyOf(variables.course);
        expect(await buildWebsite(dir)).toBe(0);
        site = path.join(dir, "html");
        staticPages = new Set(filesUnder(site, (name) => name === "index.html").map((file) => path.dirname(file).split(path.sep).join("/").replace(/^\.$/, "")));
      });
      When("the reader's pages are compared with the static site's", async () => {
        followed = await followEveryCard(SCENARIO_HOME, publication);
        readerPages = new Map([[folderOf(course), course]]);
        for (const { lo } of followed.arrivals.values()) readerPages.set(folderOf(lo), lo);
        onlyStatic = [...staticPages].filter((page) => !readerPages.has(page));
        onlyReader = [...readerPages].filter(([page]) => !staticPages.has(page)).map(([, lo]) => lo);
      });
      Then("every static page the reader has no page for shall be one of these", (_, table: { kind: string }[]) => {
        const allowed = kindsIn(table);
        const byFolder = new Map(everyLo(course).map((lo) => [folderOf(lo), lo]));
        for (const page of onlyStatic) {
          const lo = byFolder.get(page);
          expect(lo, `the static site has a page at "${page}" for nothing in the course`).toBeDefined();
          expect(allowed, `the static site has a page for ${lo!.type} ${page} and the reader does not`).toContain(lo!.type);
        }
      });
      And("every reader page the static site does not write shall be one of these", (_, table: { kind: string }[]) => {
        const allowed = kindsIn(table);
        for (const lo of onlyReader) expect(allowed, `the reader has a page for ${lo.type} ${folderOf(lo)} and the static site does not`).toContain(lo.type);
      });
      And("the static site's card for each of those shall link to a page it does not write", () => {
        for (const lo of onlyReader) {
          const holder = path.join(site, folderOf(pageOf(lo)), "index.html");
          const html = readFileSync(holder, "utf8");
          const link = `${lo.parentLo && (lo.parentLo.type === "unit" || lo.parentLo.type === "side") ? `./${lo.parentLo.id}/` : "./"}${lo.id}/index.html`;
          expect(html, `${folderOf(pageOf(lo))} has no card for ${lo.id}`).toContain(`href="${link}"`);
          expect(existsSync(path.join(site, folderOf(lo), "index.html")), `${folderOf(lo)} has a page after all`).toBe(false);
        }
      });
    });
  });

  Rule("When a course is chosen with `?course=`, the reader shall keep that course on every page reached by following its links.", ({ RuleScenarioOutline }) => {
    let home = "";
    RuleScenarioOutline("choosing <choice>", ({ Given, When, Then, And }, variables) => {
      Given('a published "demo-course" course at "<document>"', async () => {
        forgetCourses();
        publication = await publish("demo-course", variables.document);
      });
      When('a reader opens "/?course=<choice>"', async () => {
        home = await openFrontDoor(`/?course=${variables.choice}`, publication);
      });
      Then('the reader shall go to "<home>"', () => expect(home).toBe(variables.home));
      And('every card on every page shall keep "<id>" in its address', async () => {
        followed = await followEveryCard(home, publication);
        const inReader = [...followed.pages.values()].flatMap((page) => page.cards).filter((href) => href.startsWith("/"));
        expect(inReader.length).toBeGreaterThan(10);
        for (const href of inReader) expect(href.split("/")[2], href).toBe(variables.id);
      });
      And('every page those cards open shall come from "<document>" alone', () => {
        expect(new Set(publication.fetched)).toEqual(new Set([variables.document]));
        expect(followed.arrivals.size).toBeGreaterThan(10);
      });
    });
  });

  Rule("If course content carries script, then the reader shall draw that content without the script.", ({ RuleScenario }) => {
    const SCRIPT = `<script>window.compromised = true</script><img src="x.png" alt="harmless" onerror="window.compromised = true">`;
    let pages: HTMLElement[] = [];
    RuleScenario("a note, a lab and a topic summary that carry script", ({ Given, When, Then, And }) => {
      Given("a published course whose note, lab and topic carry script", async () => {
        forgetCourses();
        const dir = courseOf(
          {
            "course.md": "# Hostile Course\n\nA course with script in it.\n",
            "topic-01/topic.md": `# Topic\n\nKept text in the topic. ${SCRIPT}\n`,
            "topic-01/note-1/note.md": `# Note\n\nKept text in the note.\n\n${SCRIPT}\n`,
            "topic-01/book-a/00.Lab.md": `# Lab\n\nKept text in the lab.\n\n${SCRIPT}\n`,
            "topic-01/book-a/01.Step.md": "# Step\n\nA second step.\n"
          },
          "hostile-course"
        );
        publication = await publish(dir, SCENARIO_DOCUMENT);
      });
      When("a reader opens the topic, the note and the lab", async () => {
        pages = [];
        const home = await open(SCENARIO_HOME, publication);
        pages.push(draw(home).container);
        const topic = await open("/topic/scenario-course/topic-01", publication);
        pages.push(draw(topic).container);
        const note = await open("/note/scenario-course/topic-01/note-1", publication);
        pages.push(render(NotePage as never, { props: { data: { lo: note.lo } } as never }).container);
        const lab = await open("/lab/scenario-course/topic-01/book-a", publication);
        pages.push(render(LabPage as never, { props: { data: { lab: lab.lab } } as never }).container);
      });
      Then("no page shall contain a script element or an event handler", () => {
        for (const page of pages) {
          expect(page.querySelector("script")).toBeNull();
          expect(page.querySelector("[onerror]")).toBeNull();
        }
        expect((window as { compromised?: boolean }).compromised).toBeUndefined();
      });
      And("every page shall still show the content around the script", () => {
        const text = pages.map((page) => page.textContent).join("\n");
        for (const kept of ["Kept text in the topic", "Kept text in the note", "Kept text in the lab"]) expect(text).toContain(kept);
        expect(pages.some((page) => page.querySelector('img[alt="harmless"]'))).toBe(true);
      });
    });
  });
});
