/**
 * Binds tests/bdd/features/presence.feature.
 *
 * What runs is the real code: `@tutors/connect` deciding whether to report, `@tutors/community`'s
 * presence and Live services, the real Realtime gateway, and the components the reader and Tutors Live
 * draw. Two things stand in:
 *
 *   the database   `fetch`, answering the reads the public key makes of `tutors-connect-latest` (with
 *                  the `course_id` and `received_at` filters applied, as PostgREST would) and the
 *                  `realtime_watch` report, which says Realtime is up, so Live listens to Realtime alone
 *   the broker     the in-memory adapter (tests/support/memory-realtime.ts), put where the Supabase
 *                  adapter would be; the gateway in front of it is the real one
 *
 * The public environment names a Supabase project before anything is imported, because the services
 * decide at import whether there is one; so the modules under test are imported in the body.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { currentCourse, currentLo, tutorsId } from "@tutors/runes";
import type { Course, Lo } from "@tutors/model";
import { setPublicEnv } from "../../support/app-env-public.ts";
import { setBrowser } from "../../support/sveltekit-app.ts";
import { memoryBroker } from "../../support/memory-realtime.ts";

const broker = vi.hoisted(() => ({ adapter: null as unknown }));
vi.mock("@tutors/realtime-supabase", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  supabaseRealtimeAdapter: () => broker.adapter
}));
const memory = memoryBroker();
broker.adapter = memory.adapter;

/** The stand-in database: one table, and who asked what of the reader's server. */
interface Row {
  course_id: string;
  student_id: string;
  payload: Record<string, unknown>;
  received_at: string;
}
let rows: Row[] = [];
const posted: { path: string; body: unknown }[] = [];

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const database = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : String(input), "http://localhost/");
  if (url.pathname === "/rest/v1/rpc/realtime_watch") return json({ tier: "normal" });
  if (url.pathname === "/rest/v1/tutors-connect-latest") {
    const course = url.searchParams.get("course_id")?.replace(/^eq\./, "");
    const since = url.searchParams.get("received_at")?.replace(/^gte\./, "");
    const found = rows.filter((row) => (!course || row.course_id === course) && (!since || row.received_at >= since));
    return json(found.sort((a, b) => b.received_at.localeCompare(a.received_at)));
  }
  if (url.pathname.startsWith("/api/")) {
    posted.push({ path: `${init?.method ?? "GET"} ${url.pathname}`, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    return url.pathname === "/api/me" && (init?.method ?? "GET") === "GET" ? json({}) : new Response(null, { status: 204 });
  }
  return new Response("", { status: 404 });
}) as typeof fetch;
globalThis.fetch = database;
window.fetch = database;

setPublicEnv({ PUBLIC_ANON_MODE: "FALSE", PUBLIC_SUPABASE_URL: "https://db.example", PUBLIC_SUPABASE_ANON_KEY: "public-key" });
const { presenceService, liveService } = await import("@tutors/community");
const { tutorsConnectService } = await import("@tutors/connect");
const OnlineButton = (await import("../../../src/ui/navigation/src/buttons/OnlineButton.svelte")).default;
const LiveHome = (await import("../../../src/apps/live/src/routes/+page.svelte")).default;
const LiveCourse = (await import("../../../src/apps/live/src/routes/[courseid]/+page.svelte")).default;

const feature = await loadFeature("tests/bdd/features/presence.feature");

const COURSE_TITLES: Record<string, string> = { "web-dev-101": "Web Development", "databases-101": "Databases" };

/** The LoRecord a student's browser builds for one page, as presenceService.sendLoEvent does. */
function record(name: string, courseId: string) {
  const login = name.toLowerCase();
  return {
    courseId,
    courseUrl: `${courseId}.netlify.app`,
    courseTitle: COURSE_TITLES[courseId] ?? courseId,
    title: "Topic One",
    loRoute: `/topic/${courseId}/topic-01`,
    type: "topic",
    img: "",
    isPrivate: false,
    user: { id: login, fullName: name, avatar: `https://avatars.example/${login}.png`, sentiment: "neutral" }
  };
}

function course(courseId: string, isPrivate = false): Course {
  return { courseId, courseUrl: `${courseId}.netlify.app`, title: COURSE_TITLES[courseId] ?? courseId, isPrivate, properties: isPrivate ? { private: 1 } : {}, los: [] } as unknown as Course;
}

const lo = (courseId: string) => ({ type: "topic", id: "topic-01", title: "Topic One", route: `/topic/${courseId}/topic-01`, img: "" }) as unknown as Lo;

/** Lets the pending reads, the joins and Svelte's updates finish. */
async function settle() {
  for (let i = 0; i < 10; i++) {
    await vi.advanceTimersByTimeAsync(0);
    await tick();
  }
}

async function pass(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await settle();
}

function signIn(login: string, share: boolean) {
  localStorage.share = share ? "true" : "false";
  tutorsId.value = { login, name: login, email: `${login}@example.com`, image: "", share: share ? "true" : "false", sentiment: "neutral" } as never;
}

/** The reader's own online list, opened from the course navigation. */
async function onlineList(): Promise<HTMLElement> {
  if (!document.querySelector("[role=dialog]")) {
    const trigger = document.querySelector('[data-tour="online"]')!.closest("button")!;
    await fireEvent.click(trigger);
    await settle();
  }
  return document.querySelector("[role=dialog]") as HTMLElement;
}

describeFeature(feature, ({ Rule, BeforeEachScenario, AfterEachScenario }) => {
  BeforeEachScenario(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"], now: new Date("2026-12-16T10:00:00Z") });
    rows = [];
    posted.length = 0;
    memory.reset();
    localStorage.clear();
  });

  AfterEachScenario(async () => {
    cleanup();
    presenceService.stopPresenceListener();
    liveService.stopGlobalPresenceService();
    void liveService.courseSubscription?.close();
    tutorsId.value = null as never;
    currentCourse.value = null as never;
    currentLo.value = null as never;
    vi.useRealTimers();
  });

  /** A student opens a page: their browser reports it, and the reader's server stores it. */
  const opensAPage = (name: string, courseId: string) => {
    const login = name.toLowerCase();
    rows = rows.filter((row) => !(row.course_id === courseId && row.student_id === login));
    rows.push({ course_id: courseId, student_id: login, payload: record(name, courseId), received_at: new Date().toISOString() });
  };

  /** A student opens a page and Tutors Live hears it: the reader's server publishes to both topics. */
  const heard = async (name: string, courseId: string) => {
    await memory.adapter.publish(courseId as never, "lo-event", record(name, courseId));
    await memory.adapter.publish("tutors-all-course-access" as never, "lo-event", record(name, courseId));
    await settle();
  };

  Rule(
    "When a student who shares presence has opened a page of a course in the last five minutes, the reader shall list them in that course's online list, and shall take them off once five minutes pass with no page opened.",
    ({ RuleScenario }) => {
      RuleScenario("a student joins and then leaves the reader's online list", ({ Given, When, And, Then }) => {
        Given("{string} is reading {string} in the reader, sharing presence", async (_ctx, login: string, courseId: string) => {
          signIn(login, true);
          // What the course-reader layout's course visit does for a student who shares presence.
          await tutorsConnectService.courseVisit(course(courseId));
          render(OnlineButton);
          await settle();
          expect((await onlineList()).textContent).not.toContain("Alice");
        });
        When("{string} opens a page of {string}", (_ctx, name: string, courseId: string) => opensAPage(name, courseId));
        And("a minute passes", () => pass(60_000));
        Then("the reader's online list shall show {string}", async (_ctx, name: string) => {
          expect((await onlineList()).textContent).toContain(name);
        });
        When("five minutes pass with no page opened by {string}", () => pass(5 * 60_000));
        Then("the reader's online list shall not show {string}", async (_ctx, name: string) => {
          expect((await onlineList()).textContent).not.toContain(name);
        });
      });
    }
  );

  Rule("While a student does not share presence, or reads a private course, the reader shall report nothing about where they are.", ({ RuleScenario }) => {
    const openPage = (courseId: string, isPrivate = false) => {
      currentCourse.value = course(courseId, isPrivate);
      currentLo.value = lo(courseId);
      // As the course-reader layout does: the navigation lands, then the page reports.
      tutorsConnectService.navigating("/", `/topic/${courseId}/topic-01`);
      tutorsConnectService.navigated("/", `/topic/${courseId}/topic-01`);
      tutorsConnectService.learningEvent({ courseid: courseId, loid: "topic-01" });
    };
    const reportsNothing = async () => {
      await settle();
      expect(posted.filter((call) => call.path === "POST /api/presence" || call.path === "POST /api/live/activity")).toEqual([]);
    };

    RuleScenario("sharing on", ({ Given, When, Then, And }) => {
      Given("{string} is signed in, sharing presence", (_ctx, login: string) => signIn(login, true));
      When("they open a page of {string}", (_ctx, courseId: string) => openPage(courseId));
      Then("the reader shall report the page to presence and to Tutors Live", async () => {
        await settle();
        expect(posted.map((call) => call.path).sort()).toEqual(["POST /api/live/activity", "POST /api/presence"]);
      });
      And("the report shall carry only the learning object, the course and the student's login, name, picture and mood", () => {
        const live = posted.find((call) => call.path === "POST /api/live/activity")!.body as Record<string, unknown>;
        expect(Object.keys(live).sort()).toEqual(["courseId", "courseTitle", "courseUrl", "img", "isPrivate", "loRoute", "title", "type", "user"]);
        expect(Object.keys(live.user as object).sort()).toEqual(["avatar", "fullName", "id", "sentiment"]);
        const presence = posted.find((call) => call.path === "POST /api/presence")!.body as { courseId: string; payload: unknown };
        expect(Object.keys(presence).sort()).toEqual(["courseId", "payload"]);
        expect(presence.payload).toEqual(live);
        // No email, and nothing of the session's.
        expect(JSON.stringify(posted)).not.toContain("@example.com");
      });
    });

    RuleScenario("sharing off", ({ Given, When, Then }) => {
      Given("{string} is signed in, not sharing presence", (_ctx, login: string) => signIn(login, false));
      When("they open a page of {string}", (_ctx, courseId: string) => openPage(courseId));
      Then("the reader shall report nothing", reportsNothing);
    });

    RuleScenario("sharing turned off in this browser, from the first page after signing in", ({ Given, When, Then }) => {
      Given("{string} turned sharing off in this browser", () => {
        localStorage.share = "false";
      });
      When("they sign in and the reader reports the page before their stored status has been read", () => {
        setBrowser(true);
        try {
          // Not awaited: the layout reports the page while the stored status is still being read.
          void tutorsConnectService.reconnect({ login: "student", name: "Student", email: "student@example.com", image: "" } as never);
          openPage("web-dev-101");
        } finally {
          setBrowser(false);
        }
      });
      Then("the reader shall report nothing", reportsNothing);
    });

    RuleScenario("a private course", ({ Given, When, Then }) => {
      Given("{string} is signed in, sharing presence", (_ctx, login: string) => signIn(login, true));
      When("they open a page of a private course", () => openPage("web-dev-101", true));
      Then("the reader shall report nothing", reportsNothing);
    });
  });

  Rule(
    "When a learning event arrives over Realtime, Tutors Live shall show the student and their course on its landing page, and shall take them off once five minutes pass with no event from them.",
    ({ RuleScenario }) => {
      const tabs = () => screen.getAllByRole("tab").map((tab) => tab.textContent?.replace(/\s+/g, " ").trim());
      RuleScenario("a student joins and leaves Tutors Live's landing page", ({ Given, When, Then, And }) => {
        Given("Tutors Live's landing page is open", async () => {
          render(LiveHome);
          await settle();
          expect(memory.joined("tutors-all-course-access")).toHaveLength(1);
        });
        When("{string} opens a page of {string}, heard over Realtime", (_ctx, name: string, courseId: string) => heard(name, courseId));
        Then("the landing page shall count {int} course and {int} student", (_ctx, courses: number, students: number) => {
          expect(tabs()).toEqual(expect.arrayContaining([expect.stringMatching(new RegExp(`\\(${courses}\\)$`)), expect.stringMatching(new RegExp(`\\(${students}\\)$`))]));
          expect(liveService.coursesOnline.value).toHaveLength(courses);
          expect(liveService.studentsOnline.value).toHaveLength(students);
        });
        And("its Students tab shall show {string}", async (_ctx, name: string) => {
          await fireEvent.click(screen.getAllByRole("tab")[1]!);
          await settle();
          expect(screen.getByRole("link", { name })).toHaveAttribute("href", `https://github.com/${name.toLowerCase()}`);
        });
        When("five minutes pass with no event from {string}", () => pass(6 * 60_000));
        Then("the landing page shall count {int} courses and {int} students", (_ctx, courses: number, students: number) => {
          expect(tabs()[0]).toMatch(new RegExp(`\\(${courses}\\)$`));
          expect(tabs()[1]).toMatch(new RegExp(`\\(${students}\\)$`));
          expect(screen.queryByRole("link", { name: "Alice" })).toBeNull();
        });
      });
    }
  );

  Rule(
    "When a learning event for a course arrives over Realtime, Tutors Live's page for that course shall list the student as online now, and shall take them off once five minutes pass with no event from them.",
    ({ RuleScenario }) => {
      const onlineNow = () => screen.getByRole("heading", { level: 2, name: /online/i }).closest("section")!;
      RuleScenario("a student joins and leaves a course's page in Tutors Live", ({ Given, When, And, Then }) => {
        Given("Tutors Live's page for {string} is open", async (_ctx, courseId: string) => {
          render(LiveCourse, { props: { data: { courseid: courseId, course: course(courseId) } } });
          await settle();
          expect(memory.joined(courseId)).toHaveLength(1);
        });
        When("{string} opens a page of {string}, heard over Realtime", (_ctx, name: string, courseId: string) => heard(name, courseId));
        And("{string} opens a page of {string}, heard over Realtime", async (_ctx, name: string, courseId: string) => {
          await heard(name, courseId);
          // And a record for another course on this course's topic, which the page must not believe.
          await memory.adapter.publish("web-dev-101" as never, "lo-event", record(name, courseId));
          await settle();
        });
        Then("the course page shall list {string} as online now", (_ctx, name: string) => {
          expect(onlineNow().textContent).toContain(name);
        });
        And("the course page shall not list {string}", (_ctx, name: string) => {
          expect(onlineNow().textContent).not.toContain(name);
        });
        When("five minutes pass with no event from {string}", () => pass(6 * 60_000));
        Then("the course page shall list nobody as online now", () => {
          expect(onlineNow().textContent).not.toContain("Alice");
          expect(presenceService.studentsOnline.value).toEqual([]);
        });
      });
    }
  );
});
