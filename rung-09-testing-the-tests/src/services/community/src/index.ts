/**
 * Who else is reading. Presence for the reader (who is online in this course, read from stored
 * activity) and the live feed for Tutors Live (every course, and one course, as it happens, over
 * Realtime with stored activity as the fallback).
 *
 * Lifted from the mono-repo's `@tutors/community`, less the analytics, catalogue and health-check
 * services, which arrive with rung 10.
 * @module
 */
export { liveService } from "./services/live.svelte.ts";
export { presenceService } from "./services/presence.svelte.ts";

export type { LoUser, LoEvent, RealtimeMessages, TutorsConnectLatestRow, PresenceService, LiveService } from "./types.svelte.ts";
export { LoRecord } from "./types.svelte.ts";
export {
  supabase,
  getTutorsConnectLatestLosByCourseId,
  isReceivedAtOnLocalDay,
  isReceivedAtInLocalWeek,
  isReceivedAtInLocalMonth,
  isReceivedAtInLocalYear
} from "./utils/supabase-client.ts";
