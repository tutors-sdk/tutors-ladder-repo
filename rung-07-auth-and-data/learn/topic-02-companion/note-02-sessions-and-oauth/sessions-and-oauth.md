---
icon:
  type: mdi:cookie-outline
  color: 00979b
---

# Sessions and OAuth

How a reader signs in with GitHub, and how the server remembers them afterwards.

## Delegated sign-in

The reader keeps no passwords. It lets GitHub say who someone is, using **OAuth 2.0**. OAuth is,
strictly, a framework for *delegated authorisation*: a user lets one application act on their
behalf at another, without giving it their password. Sign-in with GitHub uses it for
authentication by asking for very little and reading back the user's identity.

The shape of the usual flow, the authorisation code flow, is:

1. The reader sends the browser to GitHub, saying which application is asking and where to come
   back to.
2. The person signs in at GitHub, on GitHub's own page, and agrees.
3. GitHub sends the browser back to the reader's registered callback with a short-lived code.
4. The reader's **server** exchanges that code, together with the application's secret, for a
   token, and uses it to ask GitHub who the person is.

The important property is in step 4. The exchange happens server to server, with a secret the
browser never sees, so a code seen in transit is of little use on its own. This is why the GitHub
client secret (`PRIVATE_AUTH_GITHUB_SECRET` in `.env.example`) is a server variable. Rung 7 does not
write this flow itself: Better Auth does, configured in
`src/services/identity/sveltekit/src/better-auth.server.ts`, and the callback is
`/api/auth/callback/github`. In development and tests a stand-in GitHub answers the same calls, so
nothing needs a real account.

## Remembering who someone is

HTTP is stateless: each request arrives alone. Once the server knows who someone is, it needs a
way to recognise their next request. That is a **session**, and in a browser it is carried in a
cookie. There are two common designs.

- **A server-side session.** The cookie holds only a random identifier; the server keeps a table
  of sessions and looks each one up. Ending a session is easy: delete the row.
- **A self-contained session.** The cookie holds the session itself, signed or encrypted with a
  key only the server has. The server needs no table, and any server with the key can read it.
  The cost is that it cannot be withdrawn early: it is valid until it expires.

Rung 7 uses the second. Better Auth encrypts the session into the cookie with `PRIVATE_AUTH_SECRET`
(JSON Web Encryption), valid for 30 days from the last visit. A cookie changed in the browser, or
made with a different secret, fails to decrypt, and the request is nobody's. Signing out clears
the cookie in that browser, but there is no list of sessions to revoke one from. The rung names
that trade-off under "Deliberately crude" in `docs/the-server.md`, rather than hiding it.

## Cookies and other sites

A browser attaches a site's cookies to requests for that site, even when another site's page
caused the request. That is the root of cross-site request forgery. The defences are well known:
cookie attributes that limit when cookies travel, checking where a request came from, and
accepting only requests that a browser will not send across sites without first asking the
server. Rung 7 uses the last two: SvelteKit refuses form posts from another origin, and every data
route accepts only JSON, which a page on another site cannot send without a permission check the
server never grants. `docs/architecture.md`, design decision 5, gives the reasoning.

## Keep the identity provider at the edge

Only `services/identity/sveltekit` imports Better Auth; the layer rule
`identity-provider-only-in-its-adapter` holds that. Everything else speaks `@tutors/identity`'s
`Actor`. Changing how people sign in should change one package, not every route.

## Read further

- RFC 6749, *The OAuth 2.0 Authorization Framework*, and RFC 9700, *Best Current Practice for
  OAuth 2.0 Security*.
- RFC 6265, *HTTP State Management Mechanism*, the standard for cookies.
- The OWASP Session Management Cheat Sheet and Cross-Site Request Forgery Prevention Cheat Sheet.
- GitHub's documentation on authorising OAuth apps.
