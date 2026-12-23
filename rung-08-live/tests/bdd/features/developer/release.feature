Feature: Release the rung

  A rung is something a person can release, not only something they can run: one version, a
  changelog that says what it holds, and artefacts anyone can build again and compare. These
  Rules are what a release owes the people who take it. `pnpm release:check` and
  `pnpm release:pack` keep them; docs/the-release.md says how a release is made.

  Rules 0064 to 0066 arrived on rung 1 and 0067 on rung 2, as test titles; rung 3 wrote them
  here with 0068, and rung 4 added 0069 and 0070: the reader is built once, and that build is
  what ships. Rung 5 added 0071 and 0072: the reader's routes join the contract, and the browser
  tests run against the archive the release ships. Rung 6 added 0073 and 0074, the stored
  preferences and the message keys in the contract; 0076, the tests a release may not ship
  without; and 0077, the axe sweep against the archive. Rule 0075, that preferences stored by
  the last release still load, runs in the browser-like component project, so it has its own
  feature, upgrade.feature. Rung 7's reader is a server, so Rule 0072 starts the archive as a
  host would rather than serving it as plain files, and the server's routes join Rule 0071's.
  Rung 7 added 0078 to 0082: the environment variables and the migrations in the contract,
  released migrations never edited, the commit and the build date answered by GET /version
  alone, and the environment contract checked against .env.example. This rung has two apps, the
  reader and Tutors Live, released together: Rules 0069, 0070, 0072 and 0081 now hold for both,
  Live's routes join Rule 0071's, and 0083 and 0084 put the Realtime messages Live is sent in the
  contract. They are numbered after the ladder's last Rule, so an id means one thing on every
  rung.

  @rule-0064 @ears-event-driven
  Rule: When asked for its version, tutors shall print the version in the rung's package.json and exit zero.

    Rationale: the version a person reports in a bug is only useful if it is the version that
    was released.

    Scenario: each way of asking
      When the author runs tutors with each of:
        | flag      |
        | --version |
        | -V        |
        | version   |
      Then each answer shall be tutors and the root package.json version

  @rule-0065 @ears-event-driven
  Rule: When a release is checked, tutors shall name every reason the rung cannot be released as the version in its package.json.

    Rationale: a release that is refused should say every reason at once, not one per attempt.

    Scenario: a rung in order
      Given a rung at 1.0.0 with a changelog section for 1.0.0, a licence and a private package
      When the release is checked
      Then there shall be no problems

    Scenario: a rung with four things wrong
      Given a rung at 1.1.0 with a changelog section for 1.0.0 only, no licence and a package that is not private
      When the release is checked
      Then the problems shall be:
        | problem                                                                                       |
        | CHANGELOG.md has no section for 1.1.0; move the Unreleased entries under "## [1.1.0] - <date>" |
        | CHANGELOG.md's newest section is 1.0.0, but package.json says 1.1.0                            |
        | LICENSE is missing                                                                            |
        | package.json must say "private": true; a rung is released on GitHub, never to a registry       |

  @rule-0066 @ears-event-driven
  Rule: When a release is packed, tutors shall write the same artefacts and the same SHA256SUMS from the same commit.

    Rationale: a checksum only proves something if anyone can build the same commit and get the
    same bytes.

    Scenario: packed twice
      When the rung is packed twice
      Then both SHA256SUMS shall be the same
      And SHA256SUMS shall list the schema and the site's archive

  @rule-0067 @ears-event-driven
  Rule: When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the contract since the last release.

    Rationale: whoever reads tutors.json or imports a package trusts the version number to say
    whether their code still works.

    Scenario: a field the last release wrote is gone
      Given a rung whose release 1.0.0 is recorded
      And the generator no longer writes the course's credits
      When the release is checked as "1.0.1"
      Then the problem shall be "tutors.json /properties/credits is no longer written: needs a major release, but 1.0.0 → 1.0.1 is a patch"

    Scenario: an export is gone
      Given a rung whose release 1.0.0 is recorded
      And @tutors/model no longer exports decorateCourseTree
      When the release is checked as "1.1.0"
      Then the problem shall be "export @tutors/model decorateCourseTree removed: needs a major release, but 1.0.0 → 1.1.0 is a minor"

    Scenario: an optional field is added
      Given a rung whose release 1.0.0 is recorded
      And the schema gains an optional licence on the course
      When the release is checked as "1.1.0"
      Then there shall be no problems

    Scenario: the first release
      Given a rung with no record of a release
      When the release is checked as "1.0.0"
      Then there shall be no problems

  @rule-0068 @ears-ubiquitous
  Rule: tutors shall carry one version, in the root package.json, and keep every package private.

    Rationale: the packages are never released on their own, so a version of their own would be
    a number nobody can act on, and a package that is not private could be published by accident.

    Scenario: the workspace as it stands
      When the workspace's package.json files are read
      Then only the root shall have a version other than 0.0.0
      And every package shall be private

  @rule-0069 @ears-event-driven
  Rule: When a release is packed, tutors shall build the reader and Tutors Live once each, ship each build as one archive, and name both in one manifest, with every file in each, its size and its SHA-256.

    Rationale: whoever hosts the reader or Live can check each file they serve against what was
    built and checked, not only the archive it arrived in; and one file says what the release
    carries, so the two apps of one version are never mixed with another's.

    Scenario: the apps as packed
      When the rung is packed
      Then SHA256SUMS shall list the reader's archive, Live's archive and the release's manifest
      And the manifest shall name each archive with its SHA-256 and every file in it, with its size and SHA-256
      And each archive shall hold its server's build/index.js and the package.json a host installs its packages from

  @rule-0070 @ears-ubiquitous
  Rule: tutors shall show the release version in each built app in exactly one place, an element marked data-tutors-build="version".

    Rationale: a person reporting a problem can read the version off the page, and two builds of
    different releases differ only where a comparison knows to look.

    Scenario: the apps as built
      Given the reader and Tutors Live the rung packs
      Then the release version shall appear in each only inside the marked element

    Scenario: the reader's source
      When the rung's source is read for the release version
      Then only the CLI, the shared build configuration, each app's server and GET /version, and TutorsVersion.svelte shall read it

    Scenario: a page that names the version a second time
      Given a built reader whose page title also carries the version "1.0.0"
      Then the problems shall be:
        | problem                                                                          |
        | 200.html carries the release version 1.0.0 outside data-tutors-build="version"   |

  @rule-0071 @ears-event-driven
  Rule: When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the reader's routes since the last release.

    Rationale: a reader's URLs are in bookmarks, in links from other pages and in courses
    themselves; a route that disappears or changes shape breaks every one of them.

    Scenario: a route is removed
      Given a rung whose release 1.0.0 is recorded
      And the reader no longer has its wall route
      When the release is checked as "1.1.0"
      Then the problem shall be "route /wall/[type]/[courseid] removed: needs a major release, but 1.0.0 → 1.1.0 is a minor"

    Scenario: a route is added
      Given a rung whose release 1.0.0 is recorded
      And the reader gains a search route
      When the release is checked as "1.1.0"
      Then there shall be no problems

    Scenario: a server route is removed
      Given a rung whose release 1.0.0 is recorded
      And the reader's server no longer answers /api/me
      When the release is checked as "1.1.0"
      Then the problem shall be "route /api/me removed: needs a major release, but 1.0.0 → 1.1.0 is a minor"

  @rule-0072 @ears-event-driven
  Rule: When a release is verified, tutors shall run the browser tests against the reader's and Tutors Live's archives, each started as a host would start it, and build nothing of its own.

    Rationale: a test of another build of the same source says nothing certain about the files a
    person downloads and hosts. Until rung 6 a host served the reader as plain files; from rung 7
    the reader is a server, and a host starts it.

    Scenario: the browser tests, pointed at the archives
      When the browser tests are configured with TUTORS_E2E_ARTEFACT and TUTORS_E2E_LIVE_ARTEFACT naming the archives, unpacked
      Then their anonymous web server shall start the reader archive's build/index.js and build nothing
      And their signed-in web server shall start the reader archive's handler behind the stand-in GitHub
      And their Live web server shall start the Live archive's build/index.js

  @rule-0073 @ears-event-driven
  Rule: When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the preferences the reader stores since the last release.

    Rationale: a student's theme, mode, reading width, code style and language are written by one
    release and read by the next. A key renamed, or a value no longer accepted, loses what the
    student chose without a word.

    Scenario: a theme is renamed
      Given a rung whose release 1.0.0 is recorded
      And the reader's "rose" theme is renamed "rosewood"
      When the release is checked as "1.1.0"
      Then the problem shall be "preference localStorage.theme no longer accepts 'rose': needs a major release, but 1.0.0 → 1.1.0 is a minor"

    Scenario: a theme is added
      Given a rung whose release 1.0.0 is recorded
      And the reader gains a "sepia" theme
      When the release is checked as "1.1.0"
      Then there shall be no problems

    Scenario: a key stored that the contract does not know
      Given a rung whose release 1.0.0 is recorded
      And a source file that stores localStorage.fontSize
      When the release is checked as "1.1.0"
      Then the problem shall be "src/ui/font-size.ts stores localStorage.fontSize, which the release contract does not record; add it to PREFERENCES in tools/release/stored.ts"

  @rule-0074 @ears-event-driven
  Rule: When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the reader's message keys since the last release.

    Scenario: a message key is removed
      Given a rung whose release 1.0.0 is recorded
      And English no longer has the message "footer.version"
      When the release is checked as "1.1.0"
      Then the problem shall be "message footer.version removed: needs a major release, but 1.0.0 → 1.1.0 is a minor"

    Scenario: a message key is added
      Given a rung whose release 1.0.0 is recorded
      And English gains the message "footer.sponsor"
      When the release is checked as "1.1.0"
      Then there shall be no problems

  @rule-0076 @ears-unwanted
  Rule: If the test that every language has every message, or the offline accessibility checks, did not run and pass, then tutors shall refuse the release.

    Rationale: `pnpm check` stops a failing test but not a missing one; a deleted or skipped test
    passes by having nothing to fail.

    Scenario: the gates
      Given the tests a release may not ship without
      Then the release shall be refused for each of:
        | report                                  | problem                                                                                                                                                                    |
        | both ran and passed                     |                                                                                                                                                                            |
        | the languages test did not run          | every message in all six languages (Rule 0022): the test "every catalogue shall hold exactly English's keys, none of them empty" in tests/bdd/steps/preferences.steps.ts did not run; a release does not ship without it |
        | the accessibility checks failed         | the offline accessibility checks: tests/unit/accessibility.test.ts failed                                                                                                  |

  @rule-0077 @ears-unwanted
  Rule: If the axe sweep did not run against the reader's archive and pass, then tutors shall refuse to call the release verified.

    Rationale: axe in a browser is the accessibility check only a drawn page allows, and the
    archive is the page a person hosts.

    Scenario: the sweep
      Given the browser tests' report
      Then release:verify shall answer each of:
        | report                     | problem                                                                                  |
        | the axe tests passed       |                                                                                          |
        | an axe test failed         | the axe sweep failed: axe finds no violation on a note page in dark                      |
        | no axe test ran            | the axe sweep did not run: no browser test is named "axe …"; a release is not verified without it |

  @rule-0078 @ears-event-driven
  Rule: When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the environment contract since the last release.

    Rationale: a deployment is configured for the release it runs. A variable it must now set, or
    one renamed, and the next release does not start properly on the same configuration.

    Scenario: a variable a deployment needs is added
      Given a rung whose release 1.0.0 is recorded
      And the environment contract gains "PRIVATE_SMTP_URL", "signed-in"
      When the release is checked as "1.1.0"
      Then the problem shall be "environment variable PRIVATE_SMTP_URL added, signed-in for the reader: needs a major release, but 1.0.0 → 1.1.0 is a minor"

    Scenario: an optional variable is added
      Given a rung whose release 1.0.0 is recorded
      And the environment contract gains "PRIVATE_SMTP_URL", "optional"
      When the release is checked as "1.1.0"
      Then there shall be no problems

    Scenario: a variable is removed
      Given a rung whose release 1.0.0 is recorded
      And the environment contract no longer has PRIVATE_TUTORS_ADMINS
      When the release is checked as "1.1.0"
      Then the problem shall be "environment variable PRIVATE_TUTORS_ADMINS removed: needs a major release, but 1.0.0 → 1.1.0 is a minor"

  @rule-0079 @ears-unwanted
  Rule: If a migration the last release recorded has been edited, renamed or removed, then tutors shall refuse the release, whatever its version.

    Rationale: a database that ran a migration never runs it again. An edit reaches fresh
    databases only, and two databases of one release would differ.

    Scenario: a released migration is edited
      Given a rung whose release 1.0.0 is recorded
      And the released migration "20261216000100_reader_table_access.sql" is edited
      When the release is checked as "2.0.0"
      Then the problem shall be "operate/supabase/migrations/20261216000100_reader_table_access.sql was released in 1.0.0 and has been edited since; a database that ran it will not run it again, so put the change in a new migration"

  @rule-0080 @ears-event-driven
  Rule: When a release is checked, tutors shall refuse a version below a major one whose new migration removes or narrows what the previous release may still use.

    Rationale: while a release is rolled out, and if it is rolled back, the previous release runs
    on the migrated database. Going back is possible only if the migration left it working.

    Scenario: a new migration drops a column
      Given a rung whose release 1.0.0 is recorded
      And a new migration that drops the column "sentiment" of "tutors-connect-users"
      When the release is checked as "1.1.0"
      Then the problem shall be "migration 20270101000000_drop_sentiment.sql line 1 drops column tutors-connect-users.sentiment, which the previous release may still use: needs a major release, but 1.0.0 → 1.1.0 is a minor"

    Scenario: the same migration in a major release
      Given a rung whose release 1.0.0 is recorded
      And a new migration that drops the column "sentiment" of "tutors-connect-users"
      When the release is checked as "2.0.0"
      Then there shall be no problems

    Scenario: a new migration only adds
      Given a rung whose release 1.0.0 is recorded
      And a new migration that adds a column with a default
      When the release is checked as "1.1.0"
      Then there shall be no problems

  @rule-0081 @ears-ubiquitous
  Rule: tutors shall answer the release version, the commit and the build date at GET /version, and keep the commit and the build date out of every other answer.

    Rationale: a person reporting a problem can say exactly what is running, and a comparison of
    two builds of one release masks one route instead of chasing a commit through every page.

    Scenario Outline: the route
      Given a build of the <app>'s server with the commit and the date it was made from
      When GET /version is asked
      Then the answer shall be <name>, the release version, that commit and that date

      Examples:
        | app    | name          |
        | reader | tutors-reader |
        | live   | tutors-live   |

    Scenario: the apps as built
      Given the reader and Tutors Live the rung packs, built with a commit and a date
      Then the commit and the date shall be in each server's code and in no file a browser is sent

    Scenario: the rung's source
      When the rung's source is read for the commit and the build date
      Then only the shared build configuration, each app's declaration and each GET /version shall name them

    Scenario: a second route that answers the commit
      Given a rung whose source also answers the commit at GET /health
      Then the problems shall be:
        | problem                                                                                                                                                                                                                                              |
        | src/apps/reader/src/routes/health/+server.ts names the commit or the build date; only GET /version may answer them (src/apps/live/src/app.d.ts, src/apps/live/src/routes/version/+server.ts, src/apps/reader/src/app.d.ts, src/apps/reader/src/routes/version/+server.ts, src/platform/app-config/src/build-identity.js, src/platform/app-config/src/vite.js) |

  @rule-0082 @ears-unwanted
  Rule: If .env.example does not name every variable the environment contract declares, or the code reads a variable the contract does not declare, then tutors shall refuse the release.

    Rationale: .env.example is where a person setting up a deployment learns what to set. A
    variable the code reads and nobody wrote down is found in production, not before.

    Scenario: the rung as it stands
      When the environment contract is checked against the code and .env.example
      Then there shall be no problems

    Scenario: a variable missing from .env.example, and one the contract does not know
      Given a rung whose .env.example has no PRIVATE_COURSE_HOSTS line
      And a server module that reads PRIVATE_SMTP_URL
      When the environment contract is checked against the code and .env.example
      Then the problems shall be:
        | problem                                                                                                                     |
        | src/apps/reader/src/lib/server/mail.ts reads PRIVATE_SMTP_URL, which the environment contract does not declare: add it to src/platform/app-config/src/env-contract.js |
        | .env.example has no PRIVATE_COURSE_HOSTS= line                                                                                |

  @rule-0083 @ears-event-driven
  Rule: When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the Realtime messages since the last release.

    Rationale: the reader's server and Tutors Live are deployed apart, so for a while a Live tab
    of the last release reads what this release broadcasts. A field it reads that is gone breaks
    it; a field it does not know it ignores.

    Scenario: a field is removed
      Given a rung whose release 1.0.0 is recorded
      And the learning event's user no longer carries "sentiment"
      When the release is checked as "1.1.0"
      Then the problem shall be "realtime event lo-event no longer carries user.sentiment: needs a major release, but 1.0.0 → 1.1.0 is a minor"

    Scenario: a field is retyped
      Given a rung whose release 1.0.0 is recorded
      And the learning event's "isPrivate" becomes a string
      When the release is checked as "1.1.0"
      Then the problem shall be "realtime event lo-event field isPrivate is now string, was boolean: needs a major release, but 1.0.0 → 1.1.0 is a minor"

    Scenario: a field is added
      Given a rung whose release 1.0.0 is recorded
      And the learning event gains an optional "duration"
      When the release is checked as "1.1.0"
      Then there shall be no problems

  @rule-0084 @ears-unwanted
  Rule: If the code sends or listens for a Realtime event that RealtimeMessages does not name, then tutors shall refuse the release.

    Rationale: the contract holds only the events it names. An event sent past it could change
    in any release, and nothing would say a Live tab depends on it.

    Scenario: the rung as it stands
      When the Realtime events in the code are checked against RealtimeMessages
      Then there shall be no problems

    Scenario: an event the contract does not name
      Given a rung whose Live feed also listens for "lo-wave"
      When the Realtime events in the code are checked against RealtimeMessages
      Then the problems shall be:
        | problem                                                                                                                                       |
        | realtime event lo-wave is sent or listened for in src/services/community/src/services/wave.ts, and src/services/community/src/types.svelte.ts's RealtimeMessages does not name it |
