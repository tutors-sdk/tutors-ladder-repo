Feature: Who else is here

  From rung 8 a signed-in student can see who else is reading their course, and a lecturer can
  watch every course at once in Tutors Live, the ladder's second application. Both are lifted from
  the mono-repo, and so are their limits. The reader's online list is read from stored activity,
  once a minute, over the last five minutes (the `tutors-connect-latest` table, one row per student
  per course). Tutors Live hears each learning event over Realtime as it happens, and reads stored
  activity instead when there is no Realtime to hear it from.

  These Rules draw the real components. The database is a stand-in that answers the reads the
  public key may make; Realtime is the real gateway over the in-memory adapter
  (tests/support/memory-realtime.ts), standing in for Supabase's broker. The ladder runs no broker
  of its own: two real browsers see each other only through a Supabase project.

  @rule-0051 @ears-event-driven
  Rule: When a student who shares presence has opened a page of a course in the last five minutes, the reader shall list them in that course's online list, and take them off once five minutes pass with no page opened.

    Scenario: a student joins and then leaves the reader's online list
      Given "student" is reading "web-dev-101" in the reader, sharing presence
      When "Alice" opens a page of "web-dev-101"
      And a minute passes
      Then the reader's online list shall show "Alice"
      When five minutes pass with no page opened by "Alice"
      Then the reader's online list shall not show "Alice"

  @rule-0052 @ears-state-driven
  Rule: While a student does not share presence, or reads a private course, the reader shall report nothing about where they are.

    Rationale: as upstream, sharing is on until the student turns it off in the profile menu, and
    the choice is kept in this browser. What is reported, when it is, is the learning object, the
    course, and the student's login, name, picture and mood: nothing else reaches the table or the
    channel (docs/the-ports.md, "Who appears").

    @inactive

    Scenario: sharing on
      Given "student" is signed in, sharing presence
      When they open a page of "web-dev-101"
      Then the reader shall report the page to presence and to Tutors Live
      And the report shall carry only the learning object, the course and the student's login, name, picture and mood

    @active

    Scenario: sharing off
      Given "student" is signed in, not sharing presence
      When they open a page of "web-dev-101"
      Then the reader shall report nothing

    Scenario: sharing turned off in this browser, from the first page after signing in
      Given "student" turned sharing off in this browser
      When they sign in and the reader reports the page before their stored status has been read
      Then the reader shall report nothing

    @active

    Scenario: a private course
      Given "student" is signed in, sharing presence
      When they open a page of a private course
      Then the reader shall report nothing

  @rule-0053 @ears-event-driven
  Rule: When a learning event arrives over Realtime, Tutors Live shall show the student and their course on its landing page, and take them off once five minutes pass with no event from them.

    Rationale: upstream Live adds a student and never takes one off; the window is a ladder change,
    the reader's own five minutes, so "online now" means the same in both applications.

    Scenario: a student joins and leaves Tutors Live's landing page
      Given Tutors Live's landing page is open
      When "Alice" opens a page of "web-dev-101", heard over Realtime
      Then the landing page shall count 1 course and 1 student
      And its Students tab shall show "Alice"
      When five minutes pass with no event from "Alice"
      Then the landing page shall count 0 courses and 0 students

  @rule-0054 @ears-event-driven
  Rule: When a learning event for a course arrives over Realtime, Tutors Live shall list the student as online now on that course's page, and take them off once five minutes pass with no event from them.

    Scenario: a student joins and leaves a course's page in Tutors Live
      Given Tutors Live's page for "web-dev-101" is open
      When "Alice" opens a page of "web-dev-101", heard over Realtime
      And "Bob" opens a page of "databases-101", heard over Realtime
      Then the course page shall list "Alice" as online now
      And the course page shall not list "Bob"
      When five minutes pass with no event from "Alice"
      Then the course page shall list nobody as online now
