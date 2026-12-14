Feature: Check a course folder

  The one command that produces nothing, and so the one that still works when everything else
  has failed. An author whose build died needs the checker more than anyone.

  @rule-0010 @ears-event-driven
  Rule: When a course breaks a rule whose severity is error, tutors shall name the rule and the folder at fault, and exit non-zero.

    Scenario: a talk with no slides
      Given a course with a talk that has no slides
      When the author runs tutors validate
      Then the program shall exit 1
      And the report shall mention each of:
        | text            |
        | V004            |
        | topic-01/talk-1 |
        | 1 error         |

    Scenario: a course with nothing wrong
      Given the demo fixture course
      When the author runs tutors validate
      Then the program shall exit 0
      And the report shall be "Everything checks out."

  @rule-0011 @ears-event-driven
  Rule: When a course breaks only rules whose severity is warning or information, tutors shall report them and exit zero.

    Rationale: a linter an author cannot ignore is a linter an author turns off. Warnings are
    advice, and advice does not fail a build — until the author asks it to.

    Scenario: a folder name with a capital and a space
      Given a course with a folder name that has a space
      When the author runs tutors validate
      Then the program shall exit 0
      And the report shall mention each of:
        | text                 |
        | warn  V007           |
        | 0 errors, 1 warning  |

    Scenario: the same course under --strict
      Given a course with a folder name that has a space
      When the author runs tutors validate with --strict
      Then the program shall exit 1

  @rule-0012 @ears-event-driven
  Rule: When the author asks for JSON output, tutors shall write the findings as a JSON array and write nothing else.

    Scenario: one finding
      Given a course with a talk that has no slides
      When the author runs tutors validate with --format json
      Then the report shall parse as a JSON array of 1 finding
      And the first finding shall be:
        | rule | severity | path             |
        | V004 | error    | topic-01/talk-1  |

    Scenario: no findings
      Given the minimal fixture course
      When the author runs tutors validate with --format json
      Then the report shall parse as a JSON array of 0 findings

  @rule-0013 @ears-event-driven
  Rule: When the target folder is not a course at all, tutors shall report that as an error and still apply every other rule.

    Rationale: a checker that needs a buildable course to run is useless to the author who
    most needs it.

    Scenario: no course.md, and a broken talk below it
      Given a folder with no course.md and a talk that has no slides
      When the author runs tutors validate
      Then the program shall exit 1
      And the report shall mention each of:
        | text |
        | V001 |
        | V004 |
