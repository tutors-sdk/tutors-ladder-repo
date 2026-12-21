/**
 * The reader's writing routes, fuzzed: the bodies a browser, or anything else, might send. Rule 0037
 * says a body that is not JSON, is too large or holds a value a route does not accept is refused with
 * a 4xx answer and changes nothing; tests/security/routes.test.ts checks it for chosen bodies, and
 * these for generated ones. Two of the limits are tested at their edge:
 *
 *   4 KB    a learning event for Tutors Live (`parseLiveActivity`, behind POST /api/live/activity),
 *           counted in UTF-8 bytes, so a title in Irish or in emoji costs what it weighs;
 *   4 MiB   a whiteboard save (PUT /api/whiteboard), the editor's scene limit. The bodies are ASCII
 *           JSON, as the editor's are for a drawing without text in other scripts.
 *
 * The routes run over a migrated PGlite, called as tests/security calls them (support/reader.ts).
 */
import fc from "fast-check";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { MAX_LIVE_ACTIVITY_BYTES, parseLiveActivity } from "@tutors/community/live-activity";
import { call, rows, startReader } from "../security/support/reader.ts";

const reader = await startReader();
const whiteboard = await import("../../src/apps/reader/src/routes/api/whiteboard/+server.ts");
const presence = await import("../../src/apps/reader/src/routes/api/presence/+server.ts");

const TABLES = ["whiteboard_scenes", "tutors-connect-latest"];
const clear = async () => {
  for (const table of TABLES) await reader.db.exec(`delete from public."${table}"`);
};
beforeEach(clear);
afterAll(() => reader.close());

const bytes = (text: string) => new TextEncoder().encode(text).length;

describe("a learning event for Tutors Live: the 4 KB limit (fuzzed)", () => {
  /** Any text a field may hold: at most 1000 UTF-16 units, from anywhere in Unicode. */
  const field = fc.string({ unit: "binary", maxLength: 1000 }).filter((s) => s.length <= 1000);

  it("refuses an event over 4096 bytes of UTF-8, and accepts one at or under it", () => {
    fc.assert(
      fc.property(field, field, field, field, (title, courseTitle, courseUrl, loRoute) => {
        const raw = JSON.stringify({ courseId: "course", title, courseTitle, courseUrl, loRoute, user: { id: "student" } });
        const parsed = parseLiveActivity(raw);
        if (bytes(raw) > MAX_LIVE_ACTIVITY_BYTES) expect(parsed).toBe("body is larger than 4 KB");
        else expect(parsed).toMatchObject({ courseId: "course", title, courseTitle, courseUrl, loRoute, user: { id: "student" } });
      })
    );
  });

  it("decides at the 4096th byte exactly, whatever the characters that fill it", () => {
    // Eight text fields of at most 1000 UTF-16 units each hold the bytes between them.
    const FIELDS = ["title", "courseTitle", "courseUrl", "loRoute", "img", "type"] as const;
    const USER = ["fullName", "avatar"] as const;
    const filler = fc.constantFrom("a", "é", "€", "😀");
    fc.assert(
      fc.property(filler, fc.integer({ min: -8, max: 8 }), (char, offset) => {
        const empty = (values: string[]) => {
          const record: Record<string, unknown> = { courseId: "course", user: { id: "student" } };
          FIELDS.forEach((key, i) => (record[key] = values[i] ?? ""));
          USER.forEach((key, i) => ((record.user as Record<string, string>)[key] = values[FIELDS.length + i] ?? ""));
          return JSON.stringify(record);
        };
        let left = MAX_LIVE_ACTIVITY_BYTES + offset - bytes(empty([]));
        const per = Math.floor(1000 / char.length);
        const values = [...FIELDS, ...USER].map(() => {
          const n = Math.min(per, Math.floor(left / bytes(char)));
          left -= n * bytes(char);
          return char.repeat(n);
        });
        // What no whole character fits goes in the last field, which the others leave empty.
        values[values.length - 1] += "a".repeat(left);
        const raw = empty(values);
        expect(bytes(raw)).toBe(MAX_LIVE_ACTIVITY_BYTES + offset);
        if (offset > 0) expect(parseLiveActivity(raw)).toBe("body is larger than 4 KB");
        else expect(typeof parseLiveActivity(raw)).toBe("object");
      })
    );
  });

  it("never throws, whatever the body, and answers an event or a reason", () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.json(), fc.jsonValue().map((v) => JSON.stringify({ courseId: "c", user: { id: "u" }, ...(typeof v === "object" && v !== null && !Array.isArray(v) ? v : { v }) }))), (raw) => {
        const parsed = parseLiveActivity(raw);
        expect(typeof parsed === "string" || (typeof parsed === "object" && parsed !== null)).toBe(true);
      })
    );
  });
});

describe("PUT /api/whiteboard (fuzzed)", () => {
  const route = () => `/whiteboard/${reader.courseA}/topic-01/whiteboard-1`;
  const LIMIT = 4 * 1024 * 1024;

  it("saves a drawing of up to 4 MiB and refuses one a byte over, saving nothing", async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: -64, max: 64 }), async (offset) => {
        await clear();
        const shell = JSON.stringify({ courseId: reader.courseA, route: route(), shared: false, elements: [{ id: "a", type: "text", text: "" }] });
        const text = "x".repeat(LIMIT + offset - shell.length);
        const body = JSON.stringify({ courseId: reader.courseA, route: route(), shared: false, elements: [{ id: "a", type: "text", text }] });
        expect(body.length).toBe(LIMIT + offset);
        const answer = await call(whiteboard.PUT as never, { who: "student", body });
        const saved = await rows(reader.db, "whiteboard_scenes");
        if (offset > 0) {
          expect(answer.status).toBe(413);
          expect(saved).toEqual([]);
        } else {
          expect(answer.status).toBe(204);
          expect(saved).toHaveLength(1);
        }
      }),
      { numRuns: 12 }
    );
  });

  it("answers any body with 204 and the student's own board, or a 4xx and nothing saved", async () => {
    const body = fc.record(
      {
        courseId: fc.oneof(fc.constant(reader.courseA), fc.string(), fc.jsonValue()),
        route: fc.oneof(fc.constant(route()), fc.string(), fc.jsonValue()),
        shared: fc.oneof(fc.constant(false), fc.jsonValue()),
        owner: fc.constantFrom("lecturer", "other"),
        elements: fc.oneof(fc.array(fc.jsonValue(), { maxLength: 4 }), fc.jsonValue())
      },
      { requiredKeys: [] }
    );
    await fc.assert(
      fc.asyncProperty(body, async (sent) => {
        await clear();
        const answer = await call(whiteboard.PUT as never, { who: "student", body: sent });
        const saved = await rows(reader.db, "whiteboard_scenes");
        if (answer.status === 204) {
          expect(saved).toHaveLength(1);
          expect(saved[0].elements).toEqual(sent.elements);
          if (sent.shared !== true) expect(String(saved[0].room_id)).toMatch(/:student$/);
        } else {
          expect(answer.status).toBeGreaterThanOrEqual(400);
          expect(answer.status).toBeLessThan(500);
          expect(saved).toEqual([]);
        }
      }),
      { numRuns: 100 }
    );
  });
});

describe("POST /api/presence (fuzzed)", () => {
  it("stores the session's student, never one the body names, or refuses with a 4xx", async () => {
    const payload = fc.record(
      {
        courseId: fc.constant(reader.courseA),
        title: fc.jsonValue(),
        loRoute: fc.oneof(fc.constant("/topic/x/topic-01"), fc.string()),
        img: fc.oneof(fc.webUrl(), fc.string()),
        type: fc.oneof(fc.constant("topic"), fc.string()),
        user: fc.record({ id: fc.constantFrom("lecturer", "other"), fullName: fc.string(), sentiment: fc.jsonValue() }, { requiredKeys: [] })
      },
      { requiredKeys: ["courseId"] }
    );
    await fc.assert(
      fc.asyncProperty(payload, async (sent) => {
        await clear();
        const answer = await call(presence.POST as never, { who: "student", body: { courseId: reader.courseA, payload: sent }, method: "POST" });
        const saved = await rows(reader.db, "tutors-connect-latest");
        if (answer.status === 204) {
          expect(saved.map((row) => [row.student_id, (row.payload as { user: { id: string } }).user.id])).toEqual([["student", "student"]]);
        } else {
          expect(answer.status).toBeGreaterThanOrEqual(400);
          expect(answer.status).toBeLessThan(500);
          expect(saved).toEqual([]);
        }
      }),
      { numRuns: 100 }
    );
  });
});
