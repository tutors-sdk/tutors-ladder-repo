/**
 * What the reader's server writes and reads with the service key, one function per question. The key
 * bypasses row-level security, so every function here scopes itself by hand: a login or a course id
 * from the caller, which the route took from the verified session or checked with `can()`. One
 * missing filter would reach every row, which is why the routes' Rules try writes as another user
 * and another course (tests/bdd/features/access.feature).
 *
 * Lifted from the mono-repo and trimmed to rung 8's tables: users, profiles, the course catalogue,
 * content locks, each student's latest learning object (presence) and whiteboard scenes. Learning
 * records and the calendar (analytics, rung 10) and the legacy lock removal are not here.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { now } from "@tutors/runtime";
import type { WhiteboardScene } from "@tutors/data-api";
import type { SessionUser } from "./http.ts";

export class StoreError extends Error {}

function fail(what: string, error: { message?: string } | null): never {
  throw new StoreError(`${what}: ${error?.message ?? "unknown error"}`);
}

export interface UserStatus {
  sentiment: string | null;
  online_status: string | null;
}

export async function upsertUser(db: SupabaseClient, user: SessionUser, status: Partial<UserStatus>): Promise<void> {
  const row: Record<string, string | null> = {
    github_id: user.login,
    avatar_url: user.image,
    full_name: user.name?.trim() || user.login,
    email: user.email,
    date_last_accessed: now().toISOString()
  };
  if (status.sentiment) row.sentiment = status.sentiment;
  if (status.online_status) row.online_status = status.online_status;
  const { error } = await db.from("tutors-connect-users").upsert(row);
  if (error) fail("tutors-connect-users upsert", error);
}

export async function getUserStatus(db: SupabaseClient, login: string): Promise<UserStatus> {
  const { data, error } = await db.from("tutors-connect-users").select("sentiment, online_status").eq("github_id", login).maybeSingle();
  if (error) fail("tutors-connect-users read", error);
  const row = data as UserStatus | null;
  return { sentiment: row?.sentiment ?? null, online_status: row?.online_status ?? null };
}

export async function updateUserStatus(db: SupabaseClient, login: string, status: Partial<UserStatus>): Promise<void> {
  const change: Record<string, string> = { date_last_accessed: now().toISOString() };
  if (status.sentiment) change.sentiment = status.sentiment;
  if (status.online_status) change.online_status = status.online_status;
  const { error } = await db.from("tutors-connect-users").update(change).eq("github_id", login);
  if (error) fail("tutors-connect-users update", error);
}

export async function getProfile(db: SupabaseClient, login: string): Promise<unknown[]> {
  const { data, error } = await db.from("tutors-connect-profiles").select("profile").eq("tutorId", login).maybeSingle();
  if (error) fail("tutors-connect-profiles read", error);
  const profile = (data as { profile?: unknown } | null)?.profile;
  return Array.isArray(profile) ? profile : [];
}

export async function saveProfile(db: SupabaseClient, login: string, visits: unknown[]): Promise<void> {
  const { error } = await db.from("tutors-connect-profiles").upsert({ tutorId: login, profile: visits });
  if (error) fail("tutors-connect-profiles upsert", error);
}

export async function recordCourseVisit(db: SupabaseClient, courseId: string, courseRecord: Record<string, unknown>): Promise<void> {
  const { data, error } = await db.from("tutors-connect-courses").select("visit_count").eq("course_id", courseId).maybeSingle();
  if (error) fail("tutors-connect-courses read", error);
  const visits = ((data as { visit_count?: number } | null)?.visit_count ?? 0) + 1;
  const { error: upsertError } = await db
    .from("tutors-connect-courses")
    .upsert({ course_id: courseId, visited_at: now().toISOString(), visit_count: visits, course_record: courseRecord }, { onConflict: "course_id" });
  if (upsertError) fail("tutors-connect-courses upsert", upsertError);
}

export async function setLock(db: SupabaseClient, login: string, courseId: string, loRoute: string, locked: boolean): Promise<void> {
  const { error } = await db
    .from("tutors_content_locks")
    .upsert({ course_id: courseId, lo_route: loRoute, locked, locked_by: login, locked_at: now().toISOString() }, { onConflict: "course_id,lo_route" });
  if (error) fail("tutors_content_locks upsert", error);
}

/** The learning object a student who shares presence is on, one row per student per course. */
export async function upsertLatest(db: SupabaseClient, login: string, courseId: string, payload: unknown): Promise<void> {
  const { error } = await db
    .from("tutors-connect-latest")
    .upsert({ course_id: courseId, student_id: login, payload, received_at: now().toISOString() }, { onConflict: "course_id,student_id" });
  if (error) fail("tutors-connect-latest upsert", error);
}

/**
 * A whiteboard's room: the learning object's shared board, or one student's own copy of it.
 */
export function whiteboardRoomId(courseId: string, route: string, owner: string | null): string {
  const base = `wb-${courseId}-${route.replace(/[^a-zA-Z0-9-]/g, "-")}`;
  // Personal rooms need a separate namespace: "route-owner" is a valid shared route.
  return owner ? `wb-personal:${encodeURIComponent(courseId)}:${encodeURIComponent(route)}:${encodeURIComponent(owner)}` : base;
}

export async function getWhiteboardScene(db: SupabaseClient, roomId: string): Promise<WhiteboardScene | null> {
  const { data, error } = await db.from("whiteboard_scenes").select("elements, app_state, files").eq("room_id", roomId).maybeSingle();
  if (error) fail("whiteboard_scenes read", error);
  const row = data as { elements: unknown; app_state: unknown; files: unknown } | null;
  return row ? { elements: row.elements, appState: row.app_state, files: row.files } : null;
}

/**
 * Saves a scene's elements. As upstream, `files` is stored empty: the editor posts only its elements,
 * so an image pasted into a whiteboard is an element pointing at a file that was never saved, and it
 * is gone on reload. Upstream's fix is an open pull request (#538), not yet in the release this rung
 * lifts from; docs/the-ports.md says more.
 */
export async function saveWhiteboardScene(db: SupabaseClient, roomId: string, elements: unknown[]): Promise<void> {
  const { error } = await db.from("whiteboard_scenes").upsert({
    room_id: roomId,
    elements,
    app_state: { viewBackgroundColor: "#ffffff" },
    files: {},
    updated_at: now().toISOString()
  });
  if (error) fail("whiteboard_scenes upsert", error);
}
