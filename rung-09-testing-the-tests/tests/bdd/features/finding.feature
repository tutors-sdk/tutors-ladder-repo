Feature: Find your way around a course

  Rung 5's reader could follow a card and nothing else. Rung 6 lifts the mono-repo's course
  navigation column: the course's calendar, its companions, a search over every learning object,
  and the walls, which until now no page linked to. Everything here is drawn from the course's
  own tutors.json; there is no new service and no new request.

  The course tree, the menus and the keyboard are a browser's question and are answered in
  tests/e2e/preferences.spec.ts.

  @rule-0026 @ears-state-driven
  Rule: While a course has a calendar, the reader shall offer it from the course navigation, drawn from the course's calendar.yaml with the current week marked.

    Rationale: upstream's calendar once came from a time service; here it is only what the
    author wrote in calendar.yaml, read by course/model when the course loads.

    @active

    Scenario: the demo course's calendar, in its second week
      Given today is "2026-09-16"
      And a published "demo-course" course
      When the reader draws the course navigation and the calendar
      Then the course navigation shall offer the calendar as "This week · Topic with no Units"
      And the calendar shall list 4 weeks, the first "Topics with units, and units with topics"
      And only the week starting "2026-09-14" shall be marked as the current week
      And that week shall show the assessment "First assignment" at "20%"

    @inactive

    Scenario: a course with no calendar
      Given today is "2026-09-16"
      And a published "minimal-course" course
      When the reader draws the course navigation and the calendar
      Then the course navigation shall offer no calendar

  @rule-0027 @ears-event-driven
  Rule: When a course becomes current, the reader shall draw that course's companions with the icons its properties name.

    Rationale: upstream the course service registers these icons while it decorates the course,
    which makes a service import the UI's themes. On the ladder the reader registers them as the
    course becomes current, so the course service still imports no UI.

    Scenario: the tutors companion's own icon
      Given a published "minimal-course" course
      And the theme's own icon for "tutors"
      When the course becomes current in the reader
      Then the icon for "tutors" shall be "mdi:school"
      And the course navigation shall link the companion "The Tutors site"

  @rule-0028 @ears-event-driven
  Rule: When a reader searches for words, the reader shall list each learning object that contains them, each result opening that object in the same course with the words to highlight.

    Rationale: the search page is where `?course=` meets a URL the reader builds itself rather
    than one the course carries, so the result links are followed back through the route loads.
    The demo course is published below a path, so its id holds an encoded `/`.

    Scenario: searching the demo course for "lecture"
      Given a published "demo-course" course below a path
      When a reader searches it for "lecture"
      Then the results shall include every talk titled "Lecture"
      And every result shall contain "lecture" in its title or its text
      And every result shall link into the same course with "highlight=lecture"
      And every result's link shall open that result's own learning object
      And the words shall be highlighted on a page opened from a result

  @rule-0029 @ears-ubiquitous
  Rule: The reader shall link each of a course's walls from its search page.

    Rationale: rung 5 offered a wall at its URL and linked it from nowhere. Upstream links the
    walls from the search page's Resources disclosure, not from the course navigation, and the
    ladder follows upstream.

    Scenario: the walls of the demo course
      Given a published "demo-course" course below a path
      When a reader opens its search page
      Then the page shall link a wall for each of "talk, note, lab"
      And each wall link shall open a wall of that kind of learning object, in the same course
