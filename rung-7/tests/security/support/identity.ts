/**
 * The reader's identity handle, driven the way a browser and SvelteKit drive it.
 *
 * `createIdentityHandle` is what hooks.server.ts installs. Here it runs with the stand-in GitHub
 * (src/apps/reader/tests/e2e/oauth-preload.mjs, which answers the server's calls to github.com
 * and api.github.com), and a small cookie jar plays the browser: it keeps what the server sets and
 * sends it back. Nothing about the handle is replaced.
 */
import type { RequestEvent } from "@sveltejs/kit";
import { createIdentityHandle } from "@tutors/identity-sveltekit/server";
import { AUTH_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, githubCallback, isSessionCookie, signInRequest } from "../../bdd/support/reader-oauth.mjs";
import { GET as actorRoute } from "../../../src/apps/reader/src/routes/actor/+server.ts";

export const ORIGIN = "http://reader.test";

/** Load the stand-in GitHub into this process, with the test credentials it insists on. */
export async function useStandInGithub(): Promise<void> {
  process.env.NODE_ENV = "test";
  process.env.PRIVATE_AUTH_SECRET = AUTH_SECRET;
  process.env.PRIVATE_AUTH_GITHUB_ID = GITHUB_CLIENT_ID;
  process.env.PRIVATE_AUTH_GITHUB_SECRET = GITHUB_CLIENT_SECRET;
  await import("../../../src/apps/reader/tests/e2e/oauth-preload.mjs");
}

/** The handle as hooks.server.ts builds it; `secret` other than the test one makes "another server". */
export function identityHandle({ enabled = true, secret = AUTH_SECRET } = {}) {
  return createIdentityHandle({ enabled: () => enabled, secret, githubId: GITHUB_CLIENT_ID, githubSecret: GITHUB_CLIENT_SECRET });
}

type Handle = ReturnType<typeof identityHandle>;

/** A browser's cookies for the reader's origin: what Set-Cookie set, less what it cleared. */
export class CookieJar {
  readonly cookies = new Map<string, string>();
  /** Every cookie the last response cleared. */
  cleared: string[] = [];

  take(response: Response): void {
    this.cleared = [];
    for (const header of response.headers.getSetCookie()) {
      const [pair, ...attributes] = header.split(";");
      const at = pair!.indexOf("=");
      const name = pair!.slice(0, at).trim();
      const value = pair!.slice(at + 1).trim();
      const expired = attributes.some((a) => /^\s*max-age=0\s*$/i.test(a)) || attributes.some((a) => /^\s*expires=/i.test(a) && new Date(a.split("=")[1]!).getTime() < Date.now());
      if (expired || value === "") {
        this.cookies.delete(name);
        this.cleared.push(name);
      } else this.cookies.set(name, value);
    }
  }

  header(): string {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
  }

  sessionCookies(): string[] {
    return [...this.cookies.keys()].filter(isSessionCookie);
  }
}

export interface Sent {
  response: Response;
  /** Who the handle decided was asking. */
  actor: RequestEvent["locals"]["actor"];
}

/** One request through the handle; anything not under /api/auth is answered by `route`, as SvelteKit would. */
export async function send(
  handle: Handle,
  jar: CookieJar,
  path: string,
  init: { method?: string; json?: unknown; origin?: string | null; route?: (event: RequestEvent) => Response | Promise<Response> } = {}
): Promise<Sent> {
  const url = new URL(path, ORIGIN);
  const headers = new Headers();
  const cookie = jar.header();
  if (cookie) headers.set("cookie", cookie);
  if (init.origin !== null && init.method && init.method !== "GET") headers.set("origin", init.origin ?? ORIGIN);
  if (init.json !== undefined) headers.set("content-type", "application/json");
  const request = new Request(url, { method: init.method ?? "GET", headers, body: init.json === undefined ? undefined : JSON.stringify(init.json) });
  const event = { url, request, locals: {}, params: {} } as unknown as RequestEvent;
  const route = init.route ?? (() => new Response("Not Found", { status: 404 }));
  const response = await handle({ event, resolve: (e: RequestEvent) => Promise.resolve(route(e)) } as never);
  jar.take(response);
  return { response, actor: event.locals.actor };
}

/** Sign in as `login` with the stand-in GitHub: start the flow, then return from "GitHub" with that code. */
export async function signIn(handle: Handle, jar: CookieJar, login: string): Promise<void> {
  const start = signInRequest("/");
  const started = await send(handle, jar, start.path, { method: "POST", json: start.json });
  if (started.response.status !== 200) throw new Error(`sign-in did not start: ${started.response.status}`);
  const { url } = (await started.response.json()) as { url: string };
  const callback = githubCallback(url, login);
  const returned = await send(handle, jar, `${callback.pathname}${callback.search}`);
  if (returned.response.status >= 400) throw new Error(`GitHub callback failed: ${returned.response.status}`);
}

/** GET /actor through the handle: the login the server names to the browser, or null for nobody. */
export async function actorLogin(handle: Handle, jar: CookieJar): Promise<string | null> {
  const { response } = await send(handle, jar, "/actor", { route: actorRoute as never });
  const body = (await response.json()) as { actor: { login: string } | null };
  return body.actor?.login ?? null;
}
