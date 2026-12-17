/**
 * Every route that writes, asked by everyone, with every kind of body: the matrix behind
 * tests/bdd/features/access.feature, which states what it is for.
 *
 * Routes are the reader's own handlers, over a migrated PGlite reached through supabase-js with the
 * service key (tests/security/support/reader.ts). "Changes nothing" is checked on the tables themselves.
 * The origin check SvelteKit makes before any route runs is tested against the built server, in
 * tests/e2e/signed-in/locks.spec.ts; what is checked here is that no route accepts the bodies a page on
 * another site can make a browser send without asking first.
 */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { call, people, rows, startReader, type Who } from "./support/reader.ts";

const reader = await startReader();
const me = await import("../../src/apps/reader/src/routes/api/me/+server.ts");
const profile = await import("../../src/apps/reader/src/routes/api/profile/+server.ts");
const visit = await import("../../src/apps/reader/src/routes/api/courses/visit/+server.ts");
const locks = await import("../../src/apps/reader/src/routes/api/courses/[courseid]/locks/+server.ts");
const presence = await import("../../src/apps/reader/src/routes/api/presence/+server.ts");
const liveActivity = await import("../../src/apps/reader/src/routes/api/live/activity/+server.ts");
const whiteboard = await import("../../src/apps/reader/src/routes/api/whiteboard/+server.ts");

const TABLES = ["tutors-connect-users", "tutors-connect-profiles", "tutors-connect-courses", "tutors_content_locks", "tutors-connect-latest", "whiteboard_scenes", "realtime_budget", "realtime_watchers"];

/** A learning event as a browser that shares presence sends it. */
const loRecord = (courseId: string) => ({ courseId, courseUrl: courseId, courseTitle: "Course", title: "Topic One", loRoute: `/topic/${courseId}/topic-01`, type: "topic", isPrivate: false, user: { id: "student", fullName: "Student", avatar: "", sentiment: "neutral" } });
const boardRoute = (courseId: string) => `/whiteboard/${courseId}/topic-01/whiteboard-1`;

async function everything(): Promise<string> {
  const all: Record<string, unknown> = {};
  for (const table of TABLES) all[table] = await rows(reader.db, table);
  return JSON.stringify(all);
}

beforeEach(async () => {
  for (const table of TABLES) await reader.db.exec(`delete from public."${table}"`);
  reader.courses.down(false);
  reader.rest.broadcasts.length = 0;
});
afterAll(() => reader.close());

type Route = {
  name: string;
  handler: (event: never) => Response | Promise<Response>;
  method: string;
  /** A body the route accepts. */
  good: () => Record<string, unknown>;
  params?: () => Record<string, string>;
  /** What a signed-in student, and the course's lecturer, get for the good body. */
  student: number;
  lecturer: number;
  /** What nobody gets for it. */
  anonymous: number;
};

const ROUTES: Route[] = [
  { name: "PUT /api/me", handler: me.PUT as never, method: "PUT", good: () => ({ sentiment: "fine" }), student: 204, lecturer: 204, anonymous: 401 },
  { name: "PUT /api/profile", handler: profile.PUT as never, method: "PUT", good: () => ({ courseVisits: [{ id: "a-course" }] }), student: 204, lecturer: 204, anonymous: 401 },
  // Anyone may report a visit: the catalogue is public, and the course's facts come from the course.
  { name: "POST /api/courses/visit", handler: visit.POST as never, method: "POST", good: () => ({ courseId: reader.courseA, courseRecord: {} }), student: 204, lecturer: 204, anonymous: 204 },
  {
    name: "PUT /api/courses/:id/locks",
    handler: locks.PUT as never,
    method: "PUT",
    params: () => ({ courseid: reader.courseA }),
    good: () => ({ loRoute: `/topic/${reader.courseA}/topic-01`, locked: true }),
    student: 403,
    lecturer: 200,
    anonymous: 401
  },
  // Rung 8.
  { name: "PATCH /api/me", handler: me.PATCH as never, method: "PATCH", good: () => ({ onlineStatus: "offline" }), student: 204, lecturer: 204, anonymous: 401 },
  { name: "POST /api/presence", handler: presence.POST as never, method: "POST", good: () => ({ courseId: reader.courseA, payload: loRecord(reader.courseA) }), student: 204, lecturer: 204, anonymous: 401 },
  // 202 with no topics: nobody is watching, so nothing is published, and nothing is charged.
  { name: "POST /api/live/activity", handler: liveActivity.POST as never, method: "POST", good: () => loRecord(reader.courseA), student: 202, lecturer: 202, anonymous: 401 },
  {
    name: "PUT /api/whiteboard",
    handler: whiteboard.PUT as never,
    method: "PUT",
    good: () => ({ courseId: reader.courseA, route: boardRoute(reader.courseA), shared: false, elements: [{ id: "a", type: "rectangle" }] }),
    student: 204,
    lecturer: 204,
    anonymous: 401
  }
];

/** Bodies a route must refuse with a 4xx, whoever sends them. */
const BAD: { what: string; body: string; contentType?: string }[] = [
  { what: "a form", body: "a=1&b=2", contentType: "application/x-www-form-urlencoded" },
  { what: "plain text", body: "{}", contentType: "text/plain" },
  { what: "multipart", body: "--b\r\n\r\n--b--", contentType: "multipart/form-data; boundary=b" },
  { what: "no content type", body: "{}", contentType: "" },
  { what: "malformed JSON", body: "{" },
  { what: "a JSON array", body: "[1]" },
  { what: "a JSON string", body: '"hello"' },
  { what: "JSON null", body: "null" },
  { what: "a body over 64 KB", body: JSON.stringify({ padding: "x".repeat(70_000) }) }
];

describe.each(ROUTES)("$name", (route) => {
  const send = (who: Who, body: unknown, contentType?: string) =>
    call(route.handler as never, { who, method: route.method, params: route.params?.() ?? {}, body, contentType });

  it.each([
    ["anonymous", "anonymous"],
    ["student", "student"],
    ["lecturer", "lecturer"]
  ] as const)("answers %s with its status for a good body", async (_label, who) => {
    const answer = await send(who, route.good());
    expect(answer.status).toBe(route[who]);
    if (answer.status >= 400) expect(await everything()).toBe(JSON.stringify(Object.fromEntries(TABLES.map((t) => [t, []]))));
  });

  it.each(BAD)("refuses $what from the lecturer, changing nothing", async ({ body, contentType }) => {
    const before = await everything();
    const answer = await send("lecturer", body, contentType === "" ? "" : contentType);
    expect(answer.status).toBeGreaterThanOrEqual(400);
    expect(answer.status).toBeLessThan(500);
    expect(await everything()).toBe(before);
  });
});

describe("what a signed-in write is keyed by", () => {
  it("PUT /api/me keys the row by the session, whatever the body names", async () => {
    await call(me.PUT as never, { who: "student", body: { github_id: "lecturer", email: "x@evil.example", full_name: "X" } });
    expect(await rows(reader.db, "tutors-connect-users")).toEqual([expect.objectContaining({ github_id: "student", email: people.student.email, full_name: people.student.name })]);
  });

  it("PUT /api/profile keys the row by the session, whatever the body names", async () => {
    await call(profile.PUT as never, { who: "student", body: { tutorId: "lecturer", courseVisits: [] } });
    expect((await rows(reader.db, "tutors-connect-profiles")).map((row) => row.tutorId)).toEqual(["student"]);
  });

  it("GET /api/profile reads only the session's own row", async () => {
    await call(profile.PUT as never, { who: "lecturer", body: { courseVisits: [{ id: "lecturers-course" }] } });
    const answer = await call(profile.GET as never, { who: "student" });
    expect(JSON.stringify(answer.body ?? null)).not.toContain("lecturers-course");
  });

  it("the lock route records the session's login as locked_by, whatever the body claims", async () => {
    const answer = await call(locks.PUT as never, {
      who: "lecturer",
      params: { courseid: reader.courseA },
      body: { loRoute: `/topic/${reader.courseA}/topic-01`, locked: true, locked_by: "student", course_id: reader.courseB }
    });
    expect(answer.status).toBe(200);
    expect(await rows(reader.db, "tutors_content_locks")).toEqual([expect.objectContaining({ course_id: reader.courseA, locked_by: "lecturer" })]);
  });

  it("a lock for one course cannot be written under another course's route", async () => {
    const answer = await call(locks.PUT as never, {
      who: "lecturer",
      params: { courseid: reader.courseB },
      body: { loRoute: `/topic/${reader.courseA}/topic-01`, locked: true }
    });
    expect(answer.status).toBe(403);
    expect(await rows(reader.db, "tutors_content_locks")).toEqual([]);
  });

  it("answers 503, not a guess, when the course's educators cannot be read", async () => {
    reader.courses.down(true);
    const answer = await call(locks.PUT as never, { who: "lecturer", params: { courseid: reader.courseUnread }, body: { loRoute: `/topic/${reader.courseUnread}/t`, locked: true } });
    expect(answer.status).toBe(503);
    expect(await rows(reader.db, "tutors_content_locks")).toEqual([]);
  });
});

describe("rung 8: presence, Tutors Live and whiteboards", () => {
  it("POST /api/presence stores the session's identity, whatever the payload claims, and nothing the route does not copy", async () => {
    const forged = { ...loRecord(reader.courseA), user: { id: "lecturer", fullName: "Lecturer", avatar: "https://evil.example/x.png", sentiment: "neutral", email: "x@evil.example" }, secret: "kept?" };
    const answer = await call(presence.POST as never, { who: "student", method: "POST", body: { courseId: reader.courseA, payload: forged } });
    expect(answer.status).toBe(204);
    const [row] = await rows(reader.db, "tutors-connect-latest");
    expect(row).toMatchObject({ course_id: reader.courseA, student_id: "student" });
    const payload = row!.payload as Record<string, unknown>;
    expect(payload.user).toEqual({ id: "student", fullName: people.student.name, avatar: people.student.image, sentiment: "neutral" });
    expect(Object.keys(payload).sort()).toEqual(["courseId", "courseTitle", "courseUrl", "isPrivate", "loRoute", "title", "type", "user"]);
    expect(JSON.stringify(row)).not.toContain("evil.example");
  });

  it("POST /api/presence refuses a payload for another course than the one it names", async () => {
    const answer = await call(presence.POST as never, { who: "student", method: "POST", body: { courseId: reader.courseA, payload: loRecord(reader.courseB) } });
    expect(answer.status).toBe(400);
    expect(await rows(reader.db, "tutors-connect-latest")).toEqual([]);
  });

  it("POST /api/live/activity publishes only while Live watches, and as the session's identity", async () => {
    await reader.db.exec(`insert into public.realtime_watchers (topic, watcher) values ('tutors-all-course-access', 'live-tab')`);
    const forged = { ...loRecord(reader.courseA), user: { id: "lecturer", fullName: "Lecturer", avatar: "https://evil.example/x.png", sentiment: "happy" } };
    const answer = await call(liveActivity.POST as never, { who: "student", method: "POST", body: forged });
    expect(answer).toEqual({ status: 202, body: { tier: "normal", topics: ["tutors-all-course-access"] } });
    await expect.poll(() => reader.rest.broadcasts.length).toBe(1);
    expect(reader.rest.broadcasts[0]).toMatchObject({ topic: "tutors-all-course-access", event: "lo-event" });
    expect((reader.rest.broadcasts[0]!.payload as { user: unknown }).user).toEqual({ id: "student", fullName: people.student.name, avatar: people.student.image, sentiment: "happy" });
    // And the day's budget was charged for it: one publish plus one watcher.
    expect((await rows(reader.db, "realtime_budget")).map((row) => Number(row.sent))).toEqual([2]);
  });

  it("POST /api/live/activity refuses a body over 4 KB, whatever its content type says", async () => {
    const answer = await call(liveActivity.POST as never, { who: "student", method: "POST", body: { ...loRecord(reader.courseA), title: "x".repeat(5000) } });
    expect(answer.status).toBe(400);
    expect(reader.rest.broadcasts).toEqual([]);
  });

  it("PUT /api/whiteboard keys a personal board by the session, and GET gives it only to its owner", async () => {
    const elements = [{ id: "a", type: "rectangle" }];
    await call(whiteboard.PUT as never, { who: "student", body: { courseId: reader.courseA, route: boardRoute(reader.courseA), shared: false, elements, owner: "lecturer" } });
    const url = (shared: boolean) => `?courseId=${encodeURIComponent(reader.courseA)}&route=${encodeURIComponent(boardRoute(reader.courseA))}&shared=${shared}`;
    const get = (who: "student" | "lecturer" | "anonymous", shared = false) => callGet(whiteboard.GET as never, who, url(shared));
    expect((await get("student")).body).toEqual({ scene: expect.objectContaining({ elements, files: {} }) });
    expect((await get("lecturer")).body).toEqual({ scene: null });
    expect((await get("anonymous")).status).toBe(401);
    expect((await get("anonymous", true)).body).toEqual({ scene: null });
    const [row] = await rows(reader.db, "whiteboard_scenes");
    expect(String(row!.room_id)).toContain("student");
    expect(String(row!.room_id)).not.toContain("lecturer");
  });

  it("PUT /api/whiteboard saves a shared board only for a course the server can read", async () => {
    const save = (courseId: string) => call(whiteboard.PUT as never, { who: "student", body: { courseId, route: boardRoute(courseId), shared: true, elements: [] } });
    expect((await save("made-up.example")).status).toBe(404);
    expect(await rows(reader.db, "whiteboard_scenes")).toEqual([]);
    expect((await save(reader.courseA)).status).toBe(204);
    expect(await rows(reader.db, "whiteboard_scenes")).toHaveLength(1);
  });

  it("PUT /api/whiteboard stores no image files, which is upstream's open flaw (#538)", async () => {
    await call(whiteboard.PUT as never, { who: "student", body: { courseId: reader.courseA, route: boardRoute(reader.courseA), shared: false, elements: [{ id: "i", type: "image", fileId: "f" }], files: { f: { dataURL: "data:image/png;base64,AAAA" } } } });
    const [row] = await rows(reader.db, "whiteboard_scenes");
    expect(row!.files).toEqual({});
  });
});

/** A GET, with its query, as SvelteKit would hand it to the route. */
async function callGet(handler: (event: never) => Response | Promise<Response>, who: "student" | "lecturer" | "anonymous", query: string) {
  const url = new URL(`http://reader.test/api/whiteboard${query}`);
  const event = { locals: { actor: who === "anonymous" ? null : people[who], locale: "en" }, params: {}, request: new Request(url), url };
  try {
    const response = await handler(event as never);
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  } catch (cause) {
    const failure = cause as { status?: number; body?: unknown };
    if (typeof failure.status === "number") return { status: failure.status, body: failure.body };
    throw cause;
  }
}
