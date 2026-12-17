Feature: Who may change what

  The thread of rung 7: a lecturer locks a topic and students stop seeing it. Hiding the topic is
  the browser's job (locks.feature). Deciding who may lock it is the server's, and it is the only
  decision on this rung that protects anything, so it is made where the browser cannot reach it:
  from the verified session, and from the course's own published list of educators, read by the
  server from the course's host. Nothing in a request decides who is asking or who teaches.

  Each Rule here calls the reader's real route handlers, as SvelteKit would after the identity
  handle has set who is asking (identity.feature proves that handle). Behind them is the real
  store, the real supabase-js client with the service key, and a real Postgres (PGlite) with the
  migrations applied, reached through tests/security/support/rest.ts, so a write the server
  should not make is a row in a table, not a call on a mock.

  The full matrix of routes, people and bodies is tests/security/routes.test.ts; these Rules
  state what it is for.

  @rule-0033 @ears-unwanted
  Rule: If a request to the data API carries no verified session, then the reader's server shall answer 401 and change nothing, and what a signed-in request changes shall be keyed by the session's login, never by a login in the request.

    Scenario Outline: nobody asks <method> <route>
      Given the reader's server with a database
      When nobody calls <method> <route>
      Then the answer shall be 401
      And no table shall have changed

      Examples:
        | method | route        |
        | GET    | /api/me      |
        | PUT    | /api/me      |
        | GET    | /api/profile |
        | PUT    | /api/profile |

    Scenario: a student who names someone else changes only their own row
      Given the reader's server with a database
      When "student" saves their details with a body that names "lecturer"
      And "student" saves a course list with a body that names "lecturer"
      Then "tutors-connect-users" shall hold one row, for "student", with the session's name and email
      And "tutors-connect-profiles" shall hold one row, for "student"

  @rule-0034 @ears-unwanted
  Rule: If anyone but an educator listed in a course's own published tutors.json asks to lock or unlock its content, then the reader's server shall refuse, and record nothing.

    Rationale: upstream has two educator checks for locks (see src/apps/reader/src/routes/api/
    courses/[courseid]/locks/+server.ts); the ladder keeps one, `can()`. The course's host is one
    the operator listed in PRIVATE_COURSE_HOSTS, so a request cannot point the server at a list
    of its own making. When the host cannot be read, the answer is 503, not a guess.

    Scenario Outline: <who> locks a topic of <course>
      Given the reader's server with a database
      When <who> locks "topic-01" in <course>
      Then the answer shall be <status>
      And the locks table shall hold <rows> rows

      Examples:
        | who        | course                     | status | rows |
        | nobody     | the lecturer's course      | 401    | 0    |
        | "student"  | the lecturer's course      | 403    | 0    |
        | "other"    | the lecturer's course      | 403    | 0    |
        | "lecturer" | another lecturer's course  | 403    | 0    |
        | "lecturer" | a course on an unknown host | 403   | 0    |
        | "lecturer" | the lecturer's course      | 200    | 1    |
        | "other"    | another lecturer's course  | 200    | 1    |

    Scenario: the lock records who made it from the session
      Given the reader's server with a database
      When "lecturer" locks "topic-01" in the lecturer's course with a body that says it was locked by "student"
      Then the lock on "topic-01" shall be locked by "lecturer"

    Scenario: an unlock is a change of the same lock
      Given the reader's server with a database
      When "lecturer" locks "topic-01" in the lecturer's course
      And "lecturer" unlocks "topic-01" in the lecturer's course
      Then the lock on "topic-01" shall be unlocked
      And the locks table shall hold 1 rows

    Scenario: the course's host cannot be read
      Given the reader's server with a database
      And the course host is down
      When "lecturer" locks "topic-01" in the lecturer's course
      Then the answer shall be 503
      And the locks table shall hold 0 rows

  @rule-0037 @ears-unwanted
  Rule: If a write's body is not JSON, is too large, or holds a value the route does not accept, then the reader's server shall refuse it with a 4xx answer and change nothing.

    Scenario Outline: the lecturer sends <what> to the lock route
      Given the reader's server with a database
      When "lecturer" sends <what> to the lock route
      Then the answer shall be <status>
      And no table shall have changed

      Examples:
        | what                              | status |
        | a form instead of JSON            | 415    |
        | text instead of JSON              | 415    |
        | malformed JSON                    | 400    |
        | a list instead of an object       | 400    |
        | a body over 64 KB                 | 413    |
        | "locked" as a string              | 400    |
        | no loRoute                        | 400    |
        | a loRoute with a space in it      | 400    |
        | a course id that climbs a folder  | 400    |

    Scenario Outline: a student sends <what>
      Given the reader's server with a database
      When "student" sends <what>
      Then the answer shall be 400
      And no table shall have changed

      Examples:
        | what                                    |
        | a sentiment that is not one of the list |
        | an online status of "away"              |
        | a course list that is not a list        |
        | a course visit with no course id        |

  @rule-0038 @ears-unwanted
  Rule: If a request that would change something comes from a page on another origin, then the reader's server shall refuse it.

    Rationale: a page on another site can make a browser send the reader's cookie with a form, a
    plain-text body or a link, without asking first; it cannot send JSON without the browser
    asking the reader's server first, and the server answers no such question (it sends no CORS
    header). So the data API takes only JSON, and Better Auth checks the origin of its own forms.
    SvelteKit's own check, which refuses a cross-site form before any route runs, is tested against
    the built server in tests/e2e/signed-in/locks.spec.ts.

    Scenario Outline: another site posts <kind> to the lock route
      Given the reader's server with a database
      When a page on another site makes the lecturer's browser post <kind> to the lock route
      Then the answer shall be 415
      And no table shall have changed

      Examples:
        | kind        |
        | a form      |
        | plain text  |
        | a multipart form |

    Scenario: no route lets another origin read its answer
      Given the reader's server with a database
      When "lecturer" locks "topic-01" in the lecturer's course
      Then the answer shall carry no access-control header

    Scenario: another site starts a sign-in
      Given the reader's server with the stand-in GitHub
      When a page on another site starts a GitHub sign-in
      Then the sign-in shall be refused with 403

    Scenario: a signed-in reader tries to change their login
      Given the reader's server with the stand-in GitHub
      When "student" signs in with GitHub
      And the student asks to change their login to "lecturer"
      Then the change shall be refused with 403
      And GET /actor shall answer "student"

  @rule-0043 @ears-event-driven
  Rule: When a browser reports a visit to a course, the reader's server shall count it only for a course it finds published on a host it may read, with the course's title taken from the course itself.

    Rationale: the catalogue is public, so what it says must come from the course, not from
    whoever reported the visit. Anyone may report a visit; that is all a report can do.

    Scenario: a visit with a made-up title
      Given the reader's server with a database
      When nobody reports a visit to the lecturer's course titled "Free Bitcoin"
      Then the answer shall be 204
      And the catalogue shall list the lecturer's course with its own title

    Scenario: a visit to a course on an unknown host
      Given the reader's server with a database
      When nobody reports a visit to a course on an unknown host
      Then the answer shall be 404
      And no table shall have changed
