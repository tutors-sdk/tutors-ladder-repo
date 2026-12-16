Feature: Build a course into tutors.json

  The course leaves the process. From here on, something we did not write depends on its
  shape, so what the file does *not* contain matters as much as what it does.

  @rule-0007 @ears-event-driven
  Rule: When the target folder holds a valid course, tutors shall write tutors.json to json/ and exit zero.

    Scenario: the minimal course
      Given the minimal fixture course
      When the author runs tutors build
      Then the program shall exit 0
      And json/tutors.json shall exist

    Scenario: the assets travel with the document
      Given the minimal fixture course
      When the author runs tutors build
      Then json/ shall hold each of these files:
        | file                                            |
        | topic-01/unit-1/talk-1-intro/introduction.pdf   |
        | topic-02/archive/archive.zip                    |

    Scenario: a folder that is not a course
      Given a folder with no course.md
      When the author runs tutors build
      Then the program shall exit 1
      And no json/ folder shall have been written

  @rule-0008 @ears-event-driven
  Rule: When the target folder holds a valid course, tutors shall write a tutors.json that conforms to the published schema.

    Rationale: a contract nothing checks is a comment. This is the Rule that makes
    @tutors/types real.

    Scenario: both fixture courses conform
      Given each fixture course
      When the author runs tutors build
      Then every document shall conform to the published schema

    Scenario: the schema refuses a field the contract does not declare
      Given a course document carrying an undeclared field
      Then the document shall not conform to the published schema

  @rule-0009 @ears-event-driven
  Rule: When tutors writes tutors.json, tutors shall write the course as it stands before any reader decorates it.

    Rationale: decorateCourseTree adds courseId, courseUrl, the indexes and the walls. Those
    are one reader's needs, and writing them into the file would make the contract that
    reader's property. This is the most important line in buildJson, and it is the absence of
    a line.

    Scenario: no decorated field reaches the file
      Given the minimal fixture course
      When the author runs tutors build
      Then the document shall carry none of these fields:
        | field       |
        | courseId    |
        | courseUrl   |
        | isPortfolio |
        | walls       |
        | loIndex     |
        | topicIndex  |

    Scenario: what the folder said does reach the file
      Given the minimal fixture course
      When the author runs tutors build
      Then the document's title shall be "Minimal Course"
      And the document's image shall still name the course url placeholder
