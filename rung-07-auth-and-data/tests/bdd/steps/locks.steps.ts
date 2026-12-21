/**
 * Binds tests/bdd/features/locks.feature.
 *
 * The reader's own pages and navigation are drawn over the published minimal course, whose
 * enrollment.yaml names `lecturer` as its educator. `@tutors/rbac` is handed a lock store as
 * hooks.client.ts hands it the reader's: here one that serves the scenario's locks and records what it
 * is asked to save, so what is drawn follows from the locks and the role and nothing else.
 *
 * Who is signed in is set as the course-reader layout sets it after GET /actor (`tutorsId`), and the
 * role is decided by the same call a signed-in course visit makes (`rbacService.checkLecturerStatus`):
 * these tests run anonymous, and an anonymous visit decides no role.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/svelte";
import type { Course, Lo } from "@tutors/model";
import { contentLocks, currentCourse, currentLo, isEducator, locksLoaded, tutorsId } from "@tutors/runes";
import { isLoRouteLocked, rbacService, setLockStore, type ContentLock, type LockStore, type LockWriteResult } from "@tutors/rbac";
import { tutorsConnectService } from "@tutors/connect";
import CoursePage from "../../../src/apps/reader/src/routes/(course-reader)/course/[courseid]/+page.svelte";
import SearchPage from "../../../src/apps/reader/src/routes/(course-reader)/search/[courseid]/+page.svelte";
import CourseNavigation from "../../../src/ui/navigation/src/CourseNavigation.svelte";
import LoContextTree from "../../../src/ui/navigation/src/LoContextTree.svelte";
import ToastProvider from "../../../src/ui/primitives/src/components/ToastProvider.svelte";
import { page } from "../../support/sveltekit-app.ts";
import { everyLo, forgetCourses, load, open, publish, READER, type Publication } from "../../support/reader.ts";

const feature = await loadFeature("tests/bdd/features/locks.feature");

const DOCUMENT = "https://locks-course.netlify.app/tutors.json";
const HOME = "/course/locks-course";

/** A lock store for one scenario: the locks it serves, the changes it was asked for, and its answer to them. */
function scenarioStore(locks: ContentLock[], answer: LockWriteResult = "saved", pending = false) {
  const asked: { courseId: string; loRoute: string; locked: boolean }[] = [];
  const store: LockStore = {
    getLocksForCourse: () => (pending ? new Promise<ContentLock[]>(() => {}) : Promise.resolve(locks)),
    upsertLock: async (courseId, loRoute, locked) => {
      asked.push({ courseId, loRoute, locked });
      return answer;
    }
  };
  return { store, asked, setAnswer: (next: LockWriteResult) => void (answer = next) };
}

describeFeature(feature, ({ AfterEachScenario, Rule }) => {
  let publication: Publication;
  let course: Course;
  let topic: Lo;
  let lockStore: ReturnType<typeof scenarioStore>;
  let container: HTMLElement;

  AfterEachScenario(() => {
    cleanup();
    forgetCourses();
    localStorage.clear();
    tutorsId.value = null as never;
    isEducator.value = false;
    rbacService.clear();
    contentLocks.value = new Map();
    currentCourse.value = null as never;
    currentLo.value = null as never;
    page.url = new URL(`${READER}/`);
  });

  const topicTitled = (title: string) => {
    const found = course.los.find((lo) => lo.title === title) ?? everyLo(course).find((lo) => lo.title === title);
    if (!found) throw new Error(`no "${title}" in the course`);
    return found;
  };

  /** Open the course as `login`, with `title` locked, and draw its home page. */
  const openAs = async (login: string, title: string, options: { pending?: boolean } = {}) => {
    forgetCourses();
    localStorage.clear();
    publication = await publish("minimal-course", DOCUMENT);
    // Which route to lock is only known once the course is loaded, so the store is given it afterwards.
    const locks: ContentLock[] = [];
    lockStore = scenarioStore(locks, "saved", options.pending);
    setLockStore(lockStore.store);
    tutorsId.value = { login, name: login, email: "", image: "", share: "true", timeout: 0 } as never;
    course = (await load(HOME, publication)).lo as Course;
    topic = topicTitled(title);
    locks.push({ course_id: course.courseId, lo_route: topic.route, locked: true, locked_by: "lecturer" } as ContentLock);
    expect(course.hasEnrollment).toBe(true);
    currentCourse.value = course;
    currentLo.value = course;
    rbacService.checkLecturerStatus(course);
    if (options.pending) tutorsConnectService.courseVisit(course);
    else await open(HOME, publication);
    container = render(CoursePage as never, { props: { data: { course, lo: course } } as never }).container;
  };

  const cards = () => [...container.querySelectorAll<HTMLElement>('[data-testid="card"]')];
  const cardFor = (title: string) => cards().find((card) => card.textContent?.includes(title));

  Rule("While a topic is locked, the reader shall leave it out of a student's cards, course tree and search, and shall count any page inside it as locked.", ({ RuleScenario }) => {
    RuleScenario('a student, with "Simple Units" locked', ({ Given, Then, And }) => {
      Given('the "minimal-course" course, opened by "student", with "Simple Units" locked', async () => {
        await openAs("student", "Simple Units");
        expect(isEducator.value).toBe(false);
        expect(locksLoaded.value).toBe(true);
      });
      Then('the course home shall offer no card for "Simple Units"', () => {
        expect(cards().length).toBeGreaterThan(0);
        expect(cardFor("Simple Units")).toBeUndefined();
      });
      And('the course home shall still offer a card for "Icons instead of images"', () => {
        expect(cardFor("Icons instead of images")).toBeDefined();
      });
      And('the course tree shall not list "Simple Units"', () => {
        const tree = render(LoContextTree, { props: { lo: course, expandAll: true } }).container;
        expect(tree.textContent).toContain("Icons instead of images");
        expect(tree.textContent).not.toContain("Simple Units");
      });
      And('a search for "Units" shall find nothing inside "Simple Units"', async () => {
        const inside = (root: HTMLElement) =>
          [...root.querySelectorAll<HTMLAnchorElement>('.search-results [data-testid="card"] a.resource-link')].filter((a) => (a.getAttribute("href") ?? "").includes(`/${topic.id}`));
        page.url = new URL(`${READER}/search/locks-course?q=Units`);
        const opened = await open(page.url.pathname + page.url.search, publication);
        const results = render(SearchPage as never, { props: { data: { course: opened.lo } } as never }).container;
        await vi.waitFor(() => expect(results.querySelector(".search-results")).not.toBeNull());
        expect(inside(results)).toEqual([]);
        // The same search with the lock lifted does find pages inside the topic, so the empty answer is the lock's doing.
        contentLocks.value = new Map();
        cleanup();
        const unlocked = render(SearchPage as never, { props: { data: { course: opened.lo } } as never }).container;
        await vi.waitFor(() => expect(inside(unlocked).length).toBeGreaterThan(0));
      });
      And('a page inside "Simple Units" shall count as locked', () => {
        contentLocks.value = new Map([[topic.route, true]]);
        // Pages of the reader's own: a web link inside the topic leaves the reader, and has no page to lock.
        const inside = everyLo(topic).filter((lo) => lo.route.startsWith("/"));
        expect(inside.length).toBeGreaterThan(0);
        for (const lo of inside) {
          expect(isLoRouteLocked(lo.route, contentLocks.value), lo.route).toBe(true);
          expect(rbacService.isLoVisibleToStudent(lo), lo.route).toBe(false);
        }
      });
    });

    RuleScenario("a student before the locks have loaded", ({ Given, Then }) => {
      Given('the "minimal-course" course, opened by "student", before its locks have loaded', async () => {
        await openAs("student", "Simple Units", { pending: true });
        expect(locksLoaded.value).toBe(false);
      });
      Then("the course home shall offer no cards yet", () => {
        expect(cards()).toEqual([]);
      });
    });
  });

  Rule(
    "While a topic is locked, the reader shall show it to an educator of the course greyed out with an Unlock button, and if the server does not save a lock change, the reader shall say so and put the lock back as it was.",
    ({ RuleScenario }) => {
      const greyedWithUnlock = (title: string) => {
        const card = cardFor(title);
        expect(card, title).toBeDefined();
        expect(card!.getAttribute("data-locked")).toBe("true");
        expect(within(card!).getByRole("button", { name: `Unlock ${title}` })).toBeInTheDocument();
      };
      const givenLecturer = async () => {
        await openAs("lecturer", "Simple Units");
        expect(isEducator.value).toBe(true);
      };
      const pressUnlock = async (title: string) => {
        await fireEvent.click(within(cardFor(title)!).getByRole("button", { name: `Unlock ${title}` }));
      };

      RuleScenario('the lecturer, with "Simple Units" locked', ({ Given, Then, And }) => {
        Given('the "minimal-course" course, opened by "lecturer", with "Simple Units" locked', givenLecturer);
        Then('the course home shall offer a greyed card for "Simple Units" with an Unlock button', () => greyedWithUnlock("Simple Units"));
        And("the course navigation shall offer Educator Control", () => {
          page.url = new URL(`${READER}${HOME}`);
          const navigation = render(CourseNavigation).container;
          expect(navigation.querySelector('[data-tour="educator-control"]')).not.toBeNull();
        });
      });

      RuleScenario("the lecturer unlocks it", ({ Given, When, Then, And }) => {
        Given('the "minimal-course" course, opened by "lecturer", with "Simple Units" locked', givenLecturer);
        When('the lecturer presses Unlock on "Simple Units"', () => pressUnlock("Simple Units"));
        Then('the lock store shall have been asked to unlock "Simple Units"', async () => {
          await vi.waitFor(() => expect(lockStore.asked).toEqual([{ courseId: course.courseId, loRoute: topic.route, locked: false }]));
        });
        And('the course home shall offer an ordinary card for "Simple Units"', async () => {
          await vi.waitFor(() => expect(cardFor("Simple Units")?.getAttribute("data-locked")).toBeNull());
          expect(within(cardFor("Simple Units")!).queryByRole("button", { name: /Unlock/ })).toBeNull();
        });
      });

      RuleScenario("the server refuses the unlock", ({ Given, And, When, Then }) => {
        let toasts: HTMLElement;
        Given('the "minimal-course" course, opened by "lecturer", with "Simple Units" locked', givenLecturer);
        And("a server that refuses lock changes", () => {
          lockStore.setAnswer("refused");
          toasts = render(ToastProvider).container;
        });
        When('the lecturer presses Unlock on "Simple Units"', () => pressUnlock("Simple Units"));
        Then('the reader shall say {string}', async (_ctx, message: string) => {
          await vi.waitFor(() => expect(toasts.ownerDocument.body.textContent).toContain(message));
          expect(lockStore.asked).toHaveLength(1);
        });
        And('the course home shall offer a greyed card for "Simple Units" with an Unlock button', async () => {
          await vi.waitFor(() => greyedWithUnlock("Simple Units"));
        });
      });

      RuleScenario("a student is offered no Educator Control", ({ Given, Then }) => {
        Given('the "minimal-course" course, opened by "student", with "Simple Units" locked', () => openAs("student", "Simple Units"));
        Then("the course navigation shall not offer Educator Control", () => {
          page.url = new URL(`${READER}${HOME}`);
          const navigation = render(CourseNavigation).container;
          expect(navigation.querySelector(".course-navigation")).not.toBeNull();
          expect(navigation.querySelector('[data-tour="educator-control"]')).toBeNull();
        });
      });
    }
  );
});
