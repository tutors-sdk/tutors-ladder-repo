Feature: Release the rung

  A rung is something a person can release, not only something they can run: one version, a
  changelog that says what it holds, and artefacts anyone can build again and compare. These
  Rules are what a release owes the people who take it. `pnpm release:check` and
  `pnpm release:pack` keep them; docs/the-release.md says how a release is made.

  Rules 0064 to 0066 arrived on rung 1 and 0067 on rung 2, as test titles; rung 3 wrote them
  here with 0068, and rung 4 added 0069 and 0070: the reader is built once, and that build is
  what ships. Rung 5 added 0071 and 0072: the reader's routes join the contract, and the browser
  tests run against the archive the release ships. This rung adds 0073 and 0074, the stored
  preferences and the message keys in the contract; 0076, the tests a release may not ship
  without; and 0077, the axe sweep against the archive. Rule 0075, that preferences stored by
  the last release still load, runs in the browser-like component project, so it has its own
  feature, upgrade.feature. They are numbered after the ladder's last Rule, so an id means one
  thing on every rung.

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
  Rule: When a release is packed, tutors shall build the reader once and ship that build as one archive, with a manifest of every file in it, its size and its SHA-256.

    Rationale: whoever hosts the reader can check each file they serve against what was built
    and checked, not only the archive it arrived in.

    Scenario: the reader as packed
      When the rung is packed
      Then SHA256SUMS shall list the reader's archive and its manifest
      And the manifest shall list every file in the reader's archive, with its size and SHA-256
      And the reader's archive shall hold the single-page app's 200.html

  @rule-0070 @ears-ubiquitous
  Rule: tutors shall show the release version in the built reader in exactly one place, an element marked data-tutors-build="version".

    Rationale: a person reporting a problem can read the version off the page, and two builds of
    different releases differ only where a comparison knows to look.

    Scenario: the reader as built
      Given the reader the rung packs
      Then the release version shall appear in it only inside the marked element

    Scenario: the reader's source
      When the rung's source is read for the release version
      Then only the CLI, the reader's build configuration and TutorsVersion.svelte shall read it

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

  @rule-0072 @ears-event-driven
  Rule: When a release is verified, tutors shall run the browser tests against the reader's archive, served as plain files with the single-page app's fallback, and build nothing of its own.

    Rationale: a test of another build of the same source says nothing certain about the files a
    person downloads and hosts.

    Scenario: the archive, served
      Given the reader's archive the rung packs, unpacked
      When it is served as plain files
      Then its tutors.json shall be answered with that file
      And a deep link shall be answered with the single-page app's 200.html
      And a path that climbs out of it shall be answered from inside it, with 200.html

    Scenario: the browser tests, pointed at the archive
      When the browser tests are configured with TUTORS_E2E_ARTEFACT naming the archive
      Then their web server shall serve that archive and build nothing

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
