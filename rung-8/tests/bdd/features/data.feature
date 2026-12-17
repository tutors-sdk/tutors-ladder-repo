Feature: What the database allows

  The reader's server holds the service key, which passes every policy, and every write goes
  through it after the checks in access.feature. The browser holds the public key, which anyone
  can read out of the page, so what that key may do is decided by the database itself: grants and
  row-level security, written in operate/supabase/migrations.

  These Rules run the migrations on a real Postgres (PGlite, in process: no Docker, no account, no
  network) that starts as a fresh Supabase project does (tests/data/schema/supabase-baseline.sql),
  then ask it as each role Supabase gives a request.

  @rule-0039 @ears-ubiquitous
  Rule: The database shall let the public key read only content locks, the course catalogue and the latest activity students share, and write nothing but a Tutors Live tab's report that it is watching; shall let a signed-in Supabase session do nothing; and shall let only the service role write.

    Rationale: upstream arrives at this by expand and contract, moving writes from the browser to
    the server while earlier browsers were still in use; the ladder has no earlier browser and
    starts from the end state (operate/supabase/migrations/20261216000100_reader_table_access.sql).
    Rung 8 adds presence's table, which the online list and Tutors Live read with the public key,
    and the whiteboards' and Live budget's tables, which only the server reaches
    (20261216000200_presence_whiteboards_and_live.sql).

    Scenario: every migration applies to a fresh project
      Given a fresh Supabase database
      When every migration in operate/supabase/migrations is applied in name order
      Then no migration shall fail
      And every table in public shall have row-level security on

    Scenario Outline: <role> reads <table>
      Given the migrated database, holding a row in every table
      When <role> reads "<table>"
      Then the read shall <outcome>

      Examples:
        | role          | table                   | outcome                   |
        | anon          | tutors_content_locks    | see every row             |
        | anon          | tutors-connect-courses  | see every row             |
        | anon          | tutors-connect-users    | be refused                |
        | anon          | tutors-connect-profiles | be refused                |
        | authenticated | tutors_content_locks    | be refused                |
        | authenticated | tutors-connect-courses  | be refused                |
        | authenticated | tutors-connect-users    | be refused                |
        | authenticated | tutors-connect-profiles | be refused                |
        | service_role  | tutors-connect-users    | see every row             |
        | service_role  | tutors-connect-profiles | see every row             |
        | anon          | tutors-connect-latest   | see every row             |
        | anon          | whiteboard_scenes       | be refused                |
        | anon          | realtime_watchers       | be refused                |
        | anon          | realtime_budget         | be refused                |
        | anon          | realtime_settings       | be refused                |
        | authenticated | tutors-connect-latest   | be refused                |
        | authenticated | whiteboard_scenes       | be refused                |
        | service_role  | whiteboard_scenes       | see every row             |

    Scenario Outline: <role> writes to <table>
      Given the migrated database, holding a row in every table
      When <role> inserts, updates and deletes in "<table>"
      Then every write shall <outcome>

      Examples:
        | role          | table                   | outcome        |
        | anon          | tutors_content_locks    | be refused     |
        | anon          | tutors-connect-courses  | be refused     |
        | anon          | tutors-connect-users    | be refused     |
        | anon          | tutors-connect-profiles | be refused     |
        | authenticated | tutors_content_locks    | be refused     |
        | authenticated | tutors-connect-users    | be refused     |
        | service_role  | tutors_content_locks    | succeed        |
        | service_role  | tutors-connect-users    | succeed        |
        | anon          | tutors-connect-latest   | be refused     |
        | anon          | whiteboard_scenes       | be refused     |
        | anon          | realtime_watchers       | be refused     |
        | anon          | realtime_budget         | be refused     |
        | authenticated | tutors-connect-latest   | be refused     |
        | service_role  | tutors-connect-latest   | succeed        |
        | service_role  | whiteboard_scenes       | succeed        |

    Scenario Outline: <role> calls <function>
      Given the migrated database, holding a row in every table
      When <role> calls "<function>"
      Then the call shall <outcome>

      Examples:
        | role          | function                    | outcome    |
        | anon          | realtime_watch              | succeed    |
        | authenticated | realtime_watch              | be refused |
        | service_role  | realtime_watch              | succeed    |
        | anon          | realtime_claim_live_publish | be refused |
        | authenticated | realtime_claim_live_publish | be refused |
        | service_role  | realtime_claim_live_publish | succeed    |

    Scenario: the public key over HTTP, as a browser holds it
      Given the migrated database, behind a Supabase-shaped HTTP API
      When a browser with the public key tries to lock "topic-01" in the lecturer's course
      And a browser with the public key tries to change the student's row
      Then both shall be refused
      And no table shall have changed

  @rule-0040 @ears-ubiquitous
  Rule: The reader shall keep the server's secrets, and every module that holds or reads them, out of everything a browser loads.

    Rationale: a variable a browser can read is public, whatever its name. SvelteKit refuses to
    bundle `$app/env/private` into browser code; the layer rules (.dependency-cruiser.cjs) refuse
    the import before the bundler is asked, and refuse a browser module that reaches the server's
    modules any other way. The built bundle itself is searched in tests/e2e/signed-in/build.spec.ts.

    Scenario: the environment contract
      Given the reader's environment contract
      Then every secret shall be private, and named PRIVATE_
      And every public variable shall be named PUBLIC_ and hold nothing secret

    Scenario: the layer rules hold, and would catch a breach
      Given the layer rules
      Then the reader's source shall break none of them
      And a page that imports the server's database module shall break "browser-reaches-no-server-module"
      And a page that imports the server's private variables shall break "private-env-only-on-the-server"
      And a page that makes its own database client shall break "database-client-in-two-places"
      And a page that imports Better Auth shall break "identity-provider-only-in-its-adapter"

  @rule-0041 @ears-ubiquitous
  Rule: The reader shall name, in its privacy inventory, every table the migrations create, and every personal column it names shall exist; and every table and database function the code uses shall be one a migration creates.

    Rationale: upstream's inventory names tables that do not exist and columns they do not have,
    so nothing could check it, and nothing did. Here the schema checks it.

    Scenario: the inventory and the code against the migrated schema
      Given the schema every migration builds
      Then every table in public shall have an entry in the privacy inventory
      And every entry shall name a table, and personal columns, that exist
      And every table the code names in a query shall exist
      And every database function the code calls shall exist, taking the arguments the code passes
