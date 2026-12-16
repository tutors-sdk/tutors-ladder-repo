import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as env from "$app/env/public";
import log, { withRequestId, withTimeout } from "@tutors/logger";
import { dataApi } from "@tutors/data-api";
import { realtimeClientOptions } from "@tutors/realtime-supabase";
import type { TutorsConnectLatestRow } from "../types.svelte.ts";

/**
 * The anonymous database client: the one place browser code may hold a database client, and it holds
 * only the public key. Row-level security decides what that key may do, and on this rung it may read
 * three tables (the content locks, the public course catalogue and each sharing student's latest
 * learning object) and call one function (`realtime_watch`, Tutors Live reporting that it watches a
 * feed). Every write goes through the reader's server (`@tutors/data-api`).
 *
 * Lifted from the mono-repo's `community/src/utils/supabase-client.ts`, less the learning records and
 * the calendar (analytics, rung 10). Ladder change: the student record and the sentiment are written
 * by `@tutors/connect` through the data API directly, so their wrappers are not here.
 */
export let supabase: SupabaseClient;

// Configuration is read at runtime. The client is only created when the app is
// not in anonymous mode AND a URL and key are present, so an unconfigured
// environment (including the SvelteKit build analysis step, which imports
// server modules with no env) degrades to "no Supabase" instead of throwing.
const supabaseConfigured = Boolean(env.PUBLIC_SUPABASE_URL && env.PUBLIC_SUPABASE_ANON_KEY);

if (env.PUBLIC_ANON_MODE !== "TRUE") {
  if (supabaseConfigured) {
    // On the server, calls made while serving a request carry its x-request-id; in the browser this is plain fetch.
    supabase = createClient(env.PUBLIC_SUPABASE_URL!, env.PUBLIC_SUPABASE_ANON_KEY!, { global: { fetch: withTimeout(withRequestId()) }, realtime: realtimeClientOptions() });
  } else {
    log.warn("Supabase is not configured (PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY missing); running without it");
  }
}

export function localYyyyMmDd(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function instantLocalYmd(iso: string | null | undefined): string | null {
  if (!iso?.trim()) return null;
  try {
    const d = new Date(iso.trim());
    if (!Number.isFinite(d.getTime())) return null;
    return localYyyyMmDd(d);
  } catch {
    return null;
  }
}

function startOfLocalMondayWeek(d: Date): number {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy.getTime();
}

/** Local calendar day match (same semantics as `localYyyyMmDd` / `instantLocalYmd`). */
export function isReceivedAtOnLocalDay(iso: string | null | undefined, ref = new Date()): boolean {
  const ymd = instantLocalYmd(iso);
  if (!ymd) return false;
  return ymd === localYyyyMmDd(ref);
}

/** Local week starting Monday, through Sunday. */
export function isReceivedAtInLocalWeek(iso: string | null | undefined, ref = new Date()): boolean {
  if (!iso?.trim()) return false;
  const d = new Date(iso.trim());
  if (!Number.isFinite(d.getTime())) return false;
  return startOfLocalMondayWeek(d) === startOfLocalMondayWeek(ref);
}

export function isReceivedAtInLocalMonth(iso: string | null | undefined, ref = new Date()): boolean {
  if (!iso?.trim()) return false;
  const d = new Date(iso.trim());
  if (!Number.isFinite(d.getTime())) return false;
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
}

export function isReceivedAtInLocalYear(iso: string | null | undefined, ref = new Date()): boolean {
  if (!iso?.trim()) return false;
  const d = new Date(iso.trim());
  if (!Number.isFinite(d.getTime())) return false;
  return d.getFullYear() === ref.getFullYear();
}

export async function upsertTutorsConnectLatestLo(loRecord: object): Promise<void> {
  const courseId = (loRecord as { courseId?: string }).courseId?.trim();
  if (!courseId) return;
  await dataApi.reportPresence({ courseId, payload: loRecord });
}

/**
 * All stored Lo snapshots for a course (one row per student, already “latest” by key).
 * Sorted by `received_at` descending (most recently updated first).
 */
export async function getTutorsConnectLatestLosByCourseId(courseId: string): Promise<TutorsConnectLatestRow[]> {
  if (env.PUBLIC_ANON_MODE === "TRUE" || typeof supabase === "undefined") return [];

  const id = courseId?.trim();
  if (!id) return [];

  const { data, error } = await supabase
    .from("tutors-connect-latest")
    .select("course_id, student_id, payload, received_at")
    .eq("course_id", id)
    .order("received_at", { ascending: false });

  if (error) {
    log.error("getTutorsConnectLatestLosByCourseId failed:", error);
    return [];
  }

  return (data ?? []) as TutorsConnectLatestRow[];
}

/**
 * Stored Lo snapshots for a course received at or after `sinceIso`: the students active recently.
 * Sorted by `received_at` descending (most recently updated first).
 * @returns null when the read fails, so a caller can tell a failure from a course nobody is in
 */
export async function getTutorsConnectRecentLosByCourseId(courseId: string, sinceIso: string): Promise<TutorsConnectLatestRow[] | null> {
  if (env.PUBLIC_ANON_MODE === "TRUE" || typeof supabase === "undefined") return [];

  const id = courseId?.trim();
  if (!id) return [];

  const { data, error } = await supabase
    .from("tutors-connect-latest")
    .select("course_id, student_id, payload, received_at")
    .eq("course_id", id)
    .gte("received_at", sinceIso)
    .order("received_at", { ascending: false });

  if (error) {
    log.error("getTutorsConnectRecentLosByCourseId failed:", error);
    return null;
  }

  return (data ?? []) as TutorsConnectLatestRow[];
}

/**
 * Stored Lo snapshots across every course received at or after `sinceIso`, at most `limit` of them:
 * Tutors Live's platform feed while it reads stored activity instead of Realtime.
 * Sorted by `received_at` descending (most recently updated first).
 * @returns null when the read fails
 */
export async function getTutorsConnectRecentLos(sinceIso: string, limit = 200): Promise<TutorsConnectLatestRow[] | null> {
  if (env.PUBLIC_ANON_MODE === "TRUE" || typeof supabase === "undefined") return [];

  const { data, error } = await supabase
    .from("tutors-connect-latest")
    .select("course_id, student_id, payload, received_at")
    .gte("received_at", sinceIso)
    .order("received_at", { ascending: false })
    .limit(limit);

  if (error) {
    log.error("getTutorsConnectRecentLos failed:", error);
    return null;
  }

  return (data ?? []) as TutorsConnectLatestRow[];
}

/** How much of the day's Live Realtime budget is spent: under 70%, from 70%, from 90% (operate/supabase/migrations/20261216000200_presence_whiteboards_and_live.sql). */
export type LiveBudgetTier = "normal" | "slow" | "paused";

/**
 * Reports this Tutors Live tab as a watcher of a Realtime topic, so the reader's server publishes to it.
 * @returns the day's budget tier, or null when the report failed (including before the migration is applied)
 */
export async function watchLiveTopic(topic: string, watcher: string): Promise<LiveBudgetTier | null> {
  if (env.PUBLIC_ANON_MODE === "TRUE" || typeof supabase === "undefined") return null;

  const { data, error } = await supabase.rpc("realtime_watch", { p_topic: topic, p_watcher: watcher });
  if (error) {
    log.warn("realtime_watch failed:", error);
    return null;
  }
  const tier = (data as { tier?: string } | null)?.tier;
  return tier === "normal" || tier === "slow" || tier === "paused" ? tier : null;
}

/** Saves the reader's online status: "offline" while they do not share presence. */
export async function updateTutorsConnectUserOnlineStatus(githubId: string, onlineStatus: "online" | "offline") {
  if (env.PUBLIC_ANON_MODE === "TRUE" || !githubId) return;
  const response = await dataApi.changeMyStatus({ onlineStatus });
  if (response && !response.ok && response.status !== 401) throw new Error(`Saving the online status failed with status ${response.status}`);
}
