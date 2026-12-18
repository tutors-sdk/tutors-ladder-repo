Feature: Who is reading

  Until rung 6 nobody was anybody: every reader saw the same course. Rung 7 lifts the mono-repo's
  sign-in. The reader's server signs a reader in with GitHub, keeps the session in an encrypted
  cookie, and sets who is asking on every request it serves. Nothing the browser says about itself
  is believed: who is asking comes only from a session the server can decrypt.

  Signing in is optional twice over. The reader is anonymous unless told otherwise, so `pnpm dev`
  needs no account, no database and no secret. And a signed-in reader for development uses the
  mono-repo's stand-in GitHub (tests/bdd/support/reader-oauth.mjs), so it needs no OAuth app.

  These Rules drive the identity handle the reader's hooks.server.ts installs, with the stand-in
  GitHub answering the server's calls to github.com. A browser signing in, the session surviving a
  reload and signing out are in tests/e2e/signed-in/locks.spec.ts.

  @rule-0030 @ears-optional-feature
  Rule: Where anonymous mode is on, which it is unless PUBLIC_ANON_MODE says otherwise, the reader shall ask no server who is reading and send nothing to one to save.

    Rationale: the ladder's promise is that `pnpm dev` needs nothing. Upstream an unset
    PUBLIC_ANON_MODE means "sign-in wanted"; the ladder reads it as TRUE (a ladder change, in
    src/platform/app-config/src/env.js), and the code that would talk to a server checks it
    before it does.

    Scenario: an unconfigured reader is anonymous
      Given the reader's declared environment
      Then an unset PUBLIC_ANON_MODE shall read as "TRUE"
      And a PUBLIC_ANON_MODE of "FALSE" shall read as "FALSE"

    Scenario: an anonymous reader asks nobody
      Given an anonymous reader whose every request fails the test
      When the reader starts, reports a visit and saves a lock
      Then no request shall have been made
      And nobody shall be signed in
      And the lock shall be kept in this browser only

    Scenario: an anonymous server signs nobody in
      Given the reader's server in anonymous mode
      When a request arrives carrying a session cookie made with the test secret
      Then the server shall treat it as nobody's

  @rule-0031 @ears-event-driven
  Rule: When a reader signs in with GitHub, the reader's server shall keep a session that names their GitHub login, and shall name only that reader to the browser.

    Rationale: every decision the server makes starts from `locals.actor`, which only the identity
    handle sets, from a cookie only the server's secret can decrypt. A cookie changed in the
    browser is not a different reader; it is nobody.

    Scenario Outline: <login> signs in
      Given the reader's server with the stand-in GitHub
      When "<login>" signs in with GitHub
      Then the session shall name "<login>"
      And GET /actor shall answer "<login>"

      Examples:
        | login    |
        | student  |
        | lecturer |

    Scenario: a cookie changed in the browser is nobody
      Given the reader's server with the stand-in GitHub
      When "student" signs in with GitHub
      And the browser changes one character of the session cookie
      Then GET /actor shall answer nobody

    Scenario: a session made with another secret is nobody
      Given the reader's server with the stand-in GitHub
      When a session for "lecturer" is made by a server with another secret
      Then GET /actor shall answer nobody

  @rule-0032 @ears-event-driven
  Rule: When a signed-in reader signs out, the reader's server shall clear the session's cookies, so that the browser's next request is nobody's.

    Scenario: the student signs out
      Given the reader's server with the stand-in GitHub
      When "student" signs in with GitHub
      And the student signs out
      Then the server shall have cleared every session cookie
      And GET /actor with the browser's remaining cookies shall answer nobody

  @rule-0042 @ears-unwanted
  Rule: If the signed-in development server or the stand-in GitHub is started outside test mode, then it shall refuse to start.

    Rationale: the stand-in GitHub signs anybody in as the lecturer. It must never be what a
    deployed reader talks to, so both the tool and the preload refuse rather than warn.

    Scenario: pnpm dev:signed-in in production mode
      When `pnpm dev:signed-in` starts with NODE_ENV "production"
      Then it shall exit with an error that names production mode
      And it shall have started nothing

    Scenario: the stand-in GitHub without test mode
      When the stand-in GitHub is loaded with NODE_ENV "production"
      Then loading it shall fail, naming the test credentials it requires
