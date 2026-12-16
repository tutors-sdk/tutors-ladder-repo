/**
 * The reader's server, as the security tests drive it: its configuration (the `$app/env` stand-ins), a
 * database behind it (PGlite through rest.ts), the courses it may read educators from (course-host.ts),
 * and a way to call a route as a given reader.
 *
 * A route is called as SvelteKit calls it, with `locals.actor` set as the identity handle sets it from a
 * verified session. tests/security/identity.test.ts proves that handle; here the actor is given, so each
 * test can say exactly who is asking.
 */
import type { PGlite } from "@electric-sql/pglite";
import { isHttpError, type RequestEvent } from "@sveltejs/kit";
import type { Actor } from "@tutors/identity";
import { migratedDatabase } from "../../../tools/scripts/checks/data-schema.ts";
import { setPrivateEnv } from "../../support/app-env-private.ts";
import { setPublicEnv } from "../../support/app-env-public.ts";
import { startCourseHost, type CourseHost } from "./course-host.ts";
import { mintKey } from "../../../tools/supabase-keys.ts";
import { startRest, type RestServer } from "./rest.ts";

/** The people the tests ask as. Logins match the stand-in GitHub's accounts (tests/bdd/support/reader-oauth.mjs). */
export const people: Record<"lecturer" | "student" | "other", Actor> = {
  lecturer: { subject: "github:1002", login: "lecturer", name: "Lecturer", email: "lecturer@example.com", image: "https://avatars.example/lecturer.png" },
  student: { subject: "github:1001", login: "student", name: "Student", email: "student@example.com", image: "https://avatars.example/student.png" },
  other: { subject: "github:1003", login: "other", name: "Other Lecturer", email: "other@example.com", image: "https://avatars.example/other.png" }
};

export type Who = keyof typeof people | "anonymous";

export interface Reader {
  db: PGlite;
  rest: RestServer;
  courses: CourseHost;
  /** The course `lecturer` teaches. */
  courseA: string;
  /** A course `other` teaches, and `lecturer` does not. */
  courseB: string;
  /** A course `lecturer` teaches that no test asks about until its host is down: no copy to fall back on. */
  courseUnread: string;
  close(): Promise<void>;
}

/**
 * A configured reader server: signed-in mode, a migrated database, two published courses. Call it once
 * per test file, before the first route import runs (the service client and the authorization module
 * are built on first use and kept).
 */
export async function startReader(): Promise<Reader> {
  const db = await migratedDatabase();
  const rest = await startRest(db);
  const courses = await startCourseHost();
  courses.publish("", ["lecturer"]);
  courses.publish("course-b", ["other"]);
  const courseA = courses.courseId("");
  const courseB = courses.courseId("course-b");
  courses.publish("course-unread", ["lecturer"]);
  const courseUnread = courses.courseId("course-unread");
  setPublicEnv({ PUBLIC_ANON_MODE: "FALSE", PUBLIC_SUPABASE_URL: rest.url, PUBLIC_SUPABASE_ANON_KEY: mintKey("anon") });
  setPrivateEnv({ PRIVATE_SUPABASE_SERVICE_ROLE_KEY: mintKey("service_role"), PRIVATE_COURSE_HOSTS: `${courseA} ${courseB} ${courseUnread}` });
  return {
    db,
    rest,
    courses,
    courseA,
    courseB,
    courseUnread,
    close: async () => {
      await rest.close();
      await courses.close();
      await db.close();
    }
  };
}

type Handler = (event: RequestEvent) => Response | Promise<Response>;

export interface Call {
  who: Who;
  params?: Record<string, string>;
  /** A JSON body; a string is sent as it is. */
  body?: unknown;
  contentType?: string;
  method?: string;
}

/** What the route answered: its status, and its JSON body when it has one. */
export interface Answer {
  status: number;
  body: unknown;
}

/** Call a route handler as `who`, the way SvelteKit would after the identity handle has run. */
export async function call(handler: Handler, request: Call): Promise<Answer> {
  const body = request.body === undefined ? undefined : typeof request.body === "string" ? request.body : JSON.stringify(request.body);
  const headers = new Headers();
  if (body !== undefined) headers.set("content-type", request.contentType ?? "application/json");
  const url = new URL("http://reader.test/api");
  const event = {
    locals: { actor: request.who === "anonymous" ? null : people[request.who], locale: "en" },
    params: request.params ?? {},
    request: new Request(url, { method: request.method ?? (body === undefined ? "GET" : "PUT"), headers, body }),
    url
  } as unknown as RequestEvent;
  try {
    const response = await handler(event);
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  } catch (cause) {
    if (isHttpError(cause)) return { status: cause.status, body: cause.body };
    // The routes' copy of SvelteKit may be a different module instance from this file's (Vite inlines
    // one, Node loads the other), so `instanceof` fails; an HttpError is still recognisable by its shape.
    if (isHttpErrorShaped(cause)) return { status: cause.status, body: cause.body };
    throw cause;
  }
}

function isHttpErrorShaped(value: unknown): value is { status: number; body: unknown } {
  return typeof value === "object" && value !== null && (value as { constructor?: { name?: string } }).constructor?.name === "HttpError" && typeof (value as { status?: unknown }).status === "number";
}

/** Rows of a table, read as the database's owner (no role, no policy): what is really there. */
export async function rows(db: PGlite, table: string): Promise<Record<string, unknown>[]> {
  const result = await db.query<Record<string, unknown>>(`select * from public."${table.replaceAll('"', '""')}"`);
  return result.rows;
}
