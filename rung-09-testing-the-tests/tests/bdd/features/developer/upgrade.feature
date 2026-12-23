Feature: Stored state outlives a release

  A student's preferences are stored in their browser by one release and read back by the next.
  release.feature's Rule 0073 refuses a version too small for a change to what is stored. This
  Rule is the other half: what the last release stored still loads, whatever the version.

  It runs in the component project, where the theme service, the code styles and the root load
  run as the reader runs them, over a browser-like storage and cookie. Rule 0075 is numbered with
  release.feature's Rules; it lives here only because that feature runs in plain Node.

  @rule-0075 @ears-event-driven
  Rule: When the reader starts, the reader shall read back every preference the last release stored with a key and value it still accepts, and start any other preference on its default.

    Rationale: an upgrade that resets a student's theme, or their language, is a release that
    broke something, even when every test of the new release passes on a fresh browser.

    Scenario: preferences as the last release stored them
      Given the preferences the last release recorded
      When the reader starts on each of them
      Then every value this release still accepts shall come back as it was stored
      And every other shall start on its default

    Scenario: every value this release records
      Given the preferences this release would record
      When the reader starts on each of them
      Then every value shall come back as it was stored
