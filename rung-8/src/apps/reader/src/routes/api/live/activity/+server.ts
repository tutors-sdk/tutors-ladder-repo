/**
 * POST /api/live/activity: Tutors Live's activity feed. The reader posts each learning event of a
 * student who shares presence here, and this publishes it to the Realtime topics a Live tab is
 * watching, within the day's budget. See receiveLiveActivity in `@tutors/community`.
 *
 * Lifted from the mono-repo. Ladder change: the route needs a session, as /api/presence does, and the
 * event's `user` is replaced with the session's login, name and picture before anything is published.
 * The browser that posts it is still the one that decides to share, as upstream; the server decides
 * who the event is about.
 */
import { error, json, type RequestHandler } from "@sveltejs/kit";
import { MAX_LIVE_ACTIVITY_BYTES, receiveLiveActivity } from "@tutors/community/live-activity";
import { requireUser } from "../../../../lib/server/api/http.ts";
import { serviceClient } from "../../../../lib/server/api/service-client.ts";

export const POST: RequestHandler = async ({ request, locals }) => {
  const user = await requireUser(locals);
  // Refuse an oversized body before reading it, when the client says how big it is.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_LIVE_ACTIVITY_BYTES) error(413, "Request body too large");
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) error(415, "Expected application/json");
  const result = await receiveLiveActivity(await request.text(), serviceClient(), { id: user.login, fullName: user.name ?? user.login, avatar: user.image ?? "" });
  return result.body === undefined ? new Response(null, { status: result.status }) : json(result.body, { status: result.status });
};
