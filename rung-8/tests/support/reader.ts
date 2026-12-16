/**
 * The reader's own route loads, run against a published fixture course.
 *
 * Navigation on this rung is a URL: a card is an `<a href>`, and what the reader shows for it
 * is whatever the route's `load` returns for that URL. So a test that follows a card does what
 * SvelteKit does with the href: pick the route by its first segment, decode the course id
 * parameter, and call that route's real `load` with the real URL. Nothing here re-implements a
 * lookup; if a route reads the wrong index, these calls read it too.
 *
 * The course is "published" by a fetch that answers one URL with the built tutors.json, so the
 * course service decorates and caches it exactly as it would in a browser.
 */
import { expect, vi } from "vitest";
import { tutorsConnectService } from "@tutors/connect";
import { locksLoaded } from "@tutors/runes";
import type { Course, Lo } from "@tutors/model";
import { courseService } from "@tutors/course/course";
import type { LiveLab, NotebookService } from "@tutors/course/course";
import { load as loadFrontDoor } from "../../src/apps/reader/src/routes/+page.ts";
import { load as loadCourse } from "../../src/apps/reader/src/routes/(course-reader)/course/[courseid]/+page.ts";
import { load as loadTopic } from "../../src/apps/reader/src/routes/(course-reader)/topic/[courseid]/[...loid]/+page.ts";
import { load as loadLab } from "../../src/apps/reader/src/routes/(course-reader)/lab/[courseid]/[...loid]/+page.ts";
import { load as loadNote } from "../../src/apps/reader/src/routes/(course-reader)/note/[courseid]/[...loid]/+page.ts";
import { load as loadTutorial } from "../../src/apps/reader/src/routes/(course-reader)/tutorial/[courseid]/[...loid]/+page.ts";
import { load as loadTalk } from "../../src/apps/reader/src/routes/(course-reader)/talk/[courseid]/[...loid]/+page.ts";
import { load as loadPanelTalk } from "../../src/apps/reader/src/routes/(course-reader)/paneltalk/[courseid]/[...loid]/+page.ts";
import { load as loadVideo } from "../../src/apps/reader/src/routes/(course-reader)/video/[courseid]/[...loid]/+page.ts";
import { load as loadWall } from "../../src/apps/reader/src/routes/(course-reader)/wall/[type]/[courseid]/+page.ts";
import { load as loadSearch } from "../../src/apps/reader/src/routes/(course-reader)/search/[courseid]/+page.ts";
import { load as loadQuiz } from "../../src/apps/reader/src/routes/(course-reader)/quiz/[courseid]/[...loid]/+page.ts";
import { load as loadNotebook } from "../../src/apps/reader/src/routes/(course-reader)/notebook/[courseid]/[...loid]/+page.ts";
import { load as loadWhiteboard } from "../../src/apps/reader/src/routes/(course-reader)/whiteboard/[courseid]/[...loid]/+page.ts";
import { tutorsJsonOf } from "./built.ts";

export const READER = "https://reader.example";

/** What a page shows: the learning object it is about, and the lab or notebook around it for those. */
export type Opened = { kind: string; lo: Lo; lab?: LiveLab; notebook?: NotebookService; los?: Lo[] };

export type Publication = { fetch: typeof fetch; fetched: string[] };

/** A fetch that serves `fixture`'s tutors.json (a fixture name, or a folder from `courseOf`) at `documentUrl` and answers 404 to anything else. */
export async function publish(fixture: string, documentUrl: string): Promise<Publication> {
  const text = JSON.stringify(await tutorsJsonOf(fixture));
  const fetched: string[] = [];
  const fetcher = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    fetched.push(url);
    const found = url === documentUrl;
    return { ok: found, status: found ? 200 : 404, statusText: found ? "OK" : "Not Found", url, text: async () => (found ? text : "") } as Response;
  });
  return { fetch: fetcher as unknown as typeof fetch, fetched };
}

/** Forget every course, lab and note, so a scenario starts with an empty cache like a fresh tab. */
export function forgetCourses(): void {
  courseService.courses.clear();
  courseService.labs.clear();
  courseService.notes.clear();
  courseService.notebooks.clear();
}

/** The front door: `/` with or without `?course=`. Returns where it redirects to. */
export async function openFrontDoor(href: string, publication: Publication): Promise<string> {
  try {
    await loadFrontDoor({ url: new URL(href, READER), fetch: publication.fetch } as never);
  } catch (thrown) {
    const redirect = thrown as { status?: number; location?: string };
    if (redirect.location) return redirect.location;
    throw thrown;
  }
  throw new Error(`${href} did not redirect`);
}

/** Follow an in-reader href the way SvelteKit would: route by its first segment, then load. */
export async function open(href: string, publication: Publication): Promise<Opened> {
  const opened = await load(href, publication);
  await visit(opened.lo);
  return opened;
}

/**
 * What the (course-reader) layout does as a course becomes current: a course visit. On rung 7 that
 * loads the course's content locks, and in a course with locks a student's cards, tree and walls
 * wait for them, so a page drawn without the visit would stay empty. Anonymous, as these tests are,
 * the visit records nothing; the locks come from the lock store the app installs, none here.
 */
async function visit(lo: Lo): Promise<void> {
  const course = (lo.type === "course" ? lo : lo.parentCourse) as Course | undefined;
  if (!course?.courseId) return;
  tutorsConnectService.courseVisit(course);
  if (course.hasEnrollment) await vi.waitFor(() => expect(locksLoaded.value).toBe(true));
}

/** Load an href without the course visit `open` makes: the page as it stands before its locks arrive. */
export async function load(href: string, publication: Publication): Promise<Opened> {
  const url = new URL(href, READER);
  const [kind, first, second] = url.pathname.split("/").filter(Boolean);
  const fetch = publication.fetch;
  const call = <T>(load: unknown, params: Record<string, string>): Promise<T> =>
    (load as (event: unknown) => Promise<T>)({ url, params, fetch });
  // SvelteKit hands a route its parameters decoded: `%2F` in the course id arrives as `/`.
  const courseid = decodeURIComponent(kind === "wall" ? second : first);
  switch (kind) {
    case "course": {
      const data = await call<{ course: Course }>(loadCourse, { courseid });
      return { kind, lo: data.course };
    }
    case "topic": {
      const data = await call<{ topic: Lo }>(loadTopic, { courseid });
      return { kind, lo: data.topic };
    }
    case "lab": {
      const data = await call<{ lab: LiveLab }>(loadLab, { courseid });
      return { kind, lo: data.lab.lab, lab: data.lab };
    }
    case "notebook": {
      const data = await call<{ notebook: NotebookService }>(loadNotebook, { courseid });
      return { kind, lo: data.notebook.notebook, notebook: data.notebook };
    }
    case "search": {
      const data = await call<{ course: Course }>(loadSearch, { courseid });
      return { kind, lo: data.course };
    }
    case "wall": {
      const data = await call<{ lo: Lo; los: Lo[] }>(loadWall, { courseid, type: first });
      return { kind, lo: data.lo, los: data.los };
    }
    default: {
      const loads: Record<string, unknown> = { note: loadNote, tutorial: loadTutorial, talk: loadTalk, paneltalk: loadPanelTalk, video: loadVideo, quiz: loadQuiz, whiteboard: loadWhiteboard };
      if (!loads[kind]) throw new Error(`no reader route for ${href}`);
      const data = await call<{ lo: Lo }>(loads[kind], { courseid });
      return { kind, lo: data.lo };
    }
  }
}

/** Every learning object below `lo`, depth first, lab steps excluded (a lab's steps are its own pages). */
export function everyLo(lo: Lo): Lo[] {
  const found: Lo[] = [];
  const visit = (node: Lo) => {
    for (const child of (node as { los?: Lo[] }).los ?? []) {
      if (child.type === "step") continue;
      found.push(child);
      visit(child);
    }
  };
  visit(lo);
  return found;
}

/** The page a learning object is drawn on: its nearest topic or course. Units have no page of their own. */
export function pageOf(lo: Lo): Lo {
  let parent = lo.parentLo!;
  while (parent.type !== "topic" && parent.type !== "course") parent = parent.parentLo!;
  return parent;
}
