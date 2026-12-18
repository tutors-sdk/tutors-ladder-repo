Feature: A locked topic, as the reader shows it

  The other half of rung 7's thread. The server decides who may lock (access.feature); the reader
  decides what a lock looks like. A student does not see what is locked; a lecturer sees it greyed
  out, with a way to unlock it.

  This is a teaching aid and not access control. tutors.json is public, and every locked page is
  in it: a student who reads the file, or turns the check off in their own browser, sees
  everything. Upstream hides locked content in the browser only, and so does the ladder. What a
  lock protects is a lecturer's pacing, not a secret.

  These Rules draw the reader's real components over a published fixture course whose
  enrollment.yaml names `lecturer` as its educator, with the course's locks served by a lock store
  as the reader's own (src/apps/reader/src/lib/lock-store.ts) is installed. The same journey in a
  browser, a lecturer and a student side by side, is tests/e2e/signed-in/locks.spec.ts.

  @rule-0035 @ears-state-driven
  Rule: While a topic is locked, the reader shall leave it out of a student's cards, course tree and search, and count any page inside it as locked.

    Scenario: a student, with "Simple Units" locked
      Given the "minimal-course" course, opened by "student", with "Simple Units" locked
      Then the course home shall offer no card for "Simple Units"
      And the course home shall still offer a card for "Icons instead of images"
      And the course tree shall not list "Simple Units"
      And a search for "Units" shall find nothing inside "Simple Units"
      And a page inside "Simple Units" shall count as locked

    Scenario: a student before the locks have loaded
      Given the "minimal-course" course, opened by "student", before its locks have loaded
      Then the course home shall offer no cards yet

  @rule-0036 @ears-state-driven
  Rule: While a topic is locked, the reader shall show it to an educator of the course greyed out with an Unlock button, and put the lock back as it was, saying so, if the server does not save a lock change.

    @active

    Scenario: the lecturer, with "Simple Units" locked
      Given the "minimal-course" course, opened by "lecturer", with "Simple Units" locked
      Then the course home shall offer a greyed card for "Simple Units" with an Unlock button
      And the course navigation shall offer Educator Control

    @inactive

    Scenario: the lecturer unlocks it
      Given the "minimal-course" course, opened by "lecturer", with "Simple Units" locked
      When the lecturer presses Unlock on "Simple Units"
      Then the lock store shall have been asked to unlock "Simple Units"
      And the course home shall offer an ordinary card for "Simple Units"

    Scenario: the server refuses the unlock
      Given the "minimal-course" course, opened by "lecturer", with "Simple Units" locked
      And a server that refuses lock changes
      When the lecturer presses Unlock on "Simple Units"
      Then the reader shall say "Lock change not saved"
      And the course home shall offer a greyed card for "Simple Units" with an Unlock button

    Scenario: a student is offered no Educator Control
      Given the "minimal-course" course, opened by "student", with "Simple Units" locked
      Then the course navigation shall not offer Educator Control
