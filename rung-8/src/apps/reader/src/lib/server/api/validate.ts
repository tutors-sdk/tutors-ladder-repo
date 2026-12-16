/**
 * What the routes accept from a request, each a function that answers the value or null.
 *
 * Lifted from the mono-repo, less the check for the analytics routes' calendar days (rung 10).
 */

/**
 * Ladder change: a course id may end in a port and carry a path, written with `%2F` (rung 5's ids:
 * `localhost:5173`, `example.org%2Fcourse`). Upstream ids are host names only. Whether the server will
 * read such a course at all is authorization.ts's question: only for a host the operator listed.
 */
const COURSE_ID = /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?(?::\d{1,5})?(?:%2F[A-Za-z0-9._~-]{1,128}){0,8}$/;

export function courseId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  return COURSE_ID.test(id) && !id.includes("..") ? id : null;
}

const LO_ROUTE = /^[A-Za-z0-9/_.@:#?=%+~-]{1,512}$/;

export function loRoute(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const route = value.trim();
  return LO_ROUTE.test(route) ? route : null;
}

export function loType(value: unknown): string | null {
  return typeof value === "string" && /^[a-z]{1,32}$/.test(value) ? value : null;
}

export function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const s = value.trim();
  if (!s || s.length > max || /\p{Cc}/u.test(s)) return null;
  return s;
}

export function sentiment(value: unknown, allowed: readonly string[]): string | null {
  return typeof value === "string" && allowed.includes(value) ? value : null;
}

export function onlineStatus(value: unknown): "online" | "offline" | null {
  return value === "online" || value === "offline" ? value : null;
}

export function imageUrl(value: unknown): string | null {
  const s = text(value, 1024);
  if (!s) return null;
  try {
    const url = new URL(s);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function icon(value: unknown): { type: string; color?: string } | null {
  if (!value || typeof value !== "object") return null;
  const v = value as { type?: unknown; color?: unknown };
  const type = text(v.type, 128);
  if (!type) return null;
  const color = text(v.color, 64);
  return color ? { type, color } : { type };
}
