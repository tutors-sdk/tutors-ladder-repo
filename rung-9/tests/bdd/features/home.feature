Feature: Open a course at its home page in a browser

  The second consumer of tutors.json, first step. Rungs 2 and 3 said the format is the
  product and the static site is merely its first reader; this is the claim being cashed,
  one page at a time. Nothing in these Rules mentions a folder, because the reader has
  never seen one. These Rules are about arriving; following the cards from here is
  navigation.feature's, from rung 5.

  @rule-0014 @ears-event-driven
  Rule: When the reader starts, the reader shall fetch the course document once and render the course home page.

    Scenario Outline: the home page of <course>
      Given a published "<course>" course
      When a reader opens the reader
      Then the reader shall have fetched the course document exactly once
      And the page shall be titled "<title>"
      And the home page shall offer "<top>" among its cards and panels

      Examples:
        | course         | title              | top                    |
        | minimal-course | Minimal Course     | Simple Units           |
        | demo-course    | Layout Demo Course | Unit at the Course Root |

  @rule-0015 @ears-unwanted
  Rule: If the course document cannot be fetched, then the reader shall reject the course route's load and render no course content.

    Rationale: the course is one file on a network the reader does not control. A blank page
    is the easiest thing to ship and the hardest thing to diagnose.

    Scenario: the document is not there
      Given a server with no course document
      When a reader opens the reader
      Then the course route shall reject with "status 404"
      And no course content shall be rendered

  @rule-0016 @ears-state-driven
  Rule: While a card is offered on the home page, the reader shall draw the card with its picture from the course's own origin.

    Rationale: every asset URL in tutors.json is absolute with the course host left as a
    `{{COURSEURL}}` hole. CourseService decorates the course with the host address so the
    card's image points back to the course origin, not to the reader host or the literal hole.

    Scenario Outline: the cards of <course> point at this origin
      Given a published "<course>" course
      When a reader opens the reader
      Then every card picture shall resolve to the course origin

      Examples:
        | course         |
        | minimal-course |
        | demo-course    |
