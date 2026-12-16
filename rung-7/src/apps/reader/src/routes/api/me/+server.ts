/**
 * GET and PUT /api/me: the signed-in user's own row in tutors-connect-users. GET reads their stored
 * sentiment and online status; PUT creates or refreshes the row on sign-in, with the name, email and
 * picture taken from the session, never from the body.
 *
 * Lifted from the mono-repo, less PATCH, which changes the sentiment or online status on their own:
 * presence and the sentiment picker that call it arrive at rung 8.
 */
import { json, error, type RequestHandler } from "@sveltejs/kit";
import type { MyStatus } from "@tutors/data-api";
import { COURSE_SENTIMENT_IDS } from "@tutors/model";
import { noContent, readJson, requireDb, requireUser } from "../../../lib/server/api/http.ts";
import { getUserStatus, upsertUser, type UserStatus } from "../../../lib/server/api/store.ts";
import * as check from "../../../lib/server/api/validate.ts";

function statusFrom(body: Record<string, unknown>): Partial<UserStatus> {
  const status: Partial<UserStatus> = {};
  if (body.sentiment !== undefined) {
    const sentiment = check.sentiment(body.sentiment, COURSE_SENTIMENT_IDS);
    if (!sentiment) error(400, "sentiment is not one of the course sentiments");
    status.sentiment = sentiment;
  }
  if (body.onlineStatus !== undefined) {
    const online = check.onlineStatus(body.onlineStatus);
    if (!online) error(400, 'onlineStatus is "online" or "offline"');
    status.online_status = online;
  }
  return status;
}

export const GET: RequestHandler = async ({ locals }) => {
  const user = await requireUser(locals);
  return json((await getUserStatus(requireDb(), user.login)) satisfies MyStatus);
};

export const PUT: RequestHandler = async ({ request, locals }) => {
  const user = await requireUser(locals);
  const status = statusFrom(await readJson(request));
  await upsertUser(requireDb(), user, status);
  return noContent();
};
