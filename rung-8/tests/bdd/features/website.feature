Feature: Build a course into a website

  A Tutors author runs one command in a course folder and gets a site. The interesting part is
  not the happy path — it is what the program does when it cannot finish, and what it does
  with the parts of a course that are easy to get silently wrong.

  A `Rule:` title *is* one requirement, written so a person can review it. The scenarios
  beneath it are the proof, and `tests/bdd/steps/website.steps.ts` binds them. A Rule no
  scenario proves, or a scenario bound to no Rule, now fails the build — which is the whole
  reason rungs 1 and 2 kept these sentences in test titles instead of a file.

  @rule-0001 @ears-event-driven
  Rule: When static generation fails, tutors shall write a diagnostic to stderr, exit non-zero and leave the course assets uncopied.

    Rationale: a half-written html/ folder that looks complete is worse than no folder at all.
    An author would publish it.

    Scenario: generation fails part-way
      Given the minimal fixture course
      And static generation that fails
      When the author runs tutors website
      Then the program shall exit 1
      And no assets shall have been copied

  @rule-0002 @ears-event-driven
  Rule: When course.md is absent from the target folder, tutors shall write a diagnostic to stderr and exit non-zero without writing any output.

    Rationale: a folder that is not a course is refused, not guessed at.

    Scenario: run outside a course
      Given a folder with no course.md
      When the author runs tutors website
      Then the program shall exit 1
      And nothing shall have been parsed

  @rule-0003 @ears-event-driven
  Rule: When the target folder holds a valid course, tutors shall write a site to html/ and exit zero.

    Scenario: the minimal course
      Given the minimal fixture course
      When the author runs tutors website
      Then the program shall exit 0
      And the site shall hold "index.html"

  @rule-0004 @ears-event-driven
  Rule: When a learning object provides an image file or an icon, tutors shall name that picture in every image element it writes for the learning object.

    Rationale: a card with an empty src renders as a broken image in every browser, and the
    build still exits zero. Nothing else in the pipeline notices.

    Note: a composite with no image file of its own does produce such an element. The
    published layout-reference-course has three. Both fixture courses therefore give every
    composite a picture, so this rule stays provable.

    Scenario: no image element names a folder instead of a file
      Given the demo fixture course
      When the author runs tutors website
      Then every image element in the site shall name a file

    Scenario: an icon named in front matter is drawn
      Given the demo fixture course
      When the author runs tutors website
      Then the site shall draw these icons:
        | icon                          |
        | heroicons-outline:book-open   |
        | mdi:web                       |

    Scenario: a lab takes its card picture from its img folder
      Given the demo fixture course
      When the author runs tutors website
      Then the site shall refer to "book-a/img/main.png"

  @rule-0005 @ears-event-driven
  Rule: When a course nests units, side units and topics in any arrangement, tutors shall build a page for each at the path its folders describe.

    Rationale: most authors use topic/unit/object and assume that is the only shape. A unit
    can sit at the course root, a side unit can hold topics, and a topic can sit inside a unit
    inside a topic. Nothing in the generator cares.

    Scenario: composites nest freely and the site follows the folders
      Given the demo fixture course
      When the author runs tutors website
      Then a page shall exist at each of these routes:
        | route                              | arrangement                            |
        | unit-1                             | a unit at the course root              |
        | side-unit                          | a side unit at the course root         |
        | side-unit/topic-02                 | a topic inside a side unit             |
        | unit-2/topic-05/unit-1/topic-05-1  | a topic three composites deep          |
        | side-unit/topic-03/talk-1          | an object in a topic with no units     |

  @rule-0006 @ears-event-driven
  Rule: When a course references a PDF, an archive or an image, tutors shall copy that file into the built site at the path the page refers to.

    Scenario: the demo course's talk, tutorial, archive and lab image
      Given the demo fixture course
      When the author runs tutors website
      Then the site shall hold each of these files:
        | file                                                          |
        | unit-1/talk-1/talk.pdf                                        |
        | side-unit/topic-02/unit-2/tutorial-1/problem-sheet-1.pdf      |
        | side-unit/topic-02/unit-2/archive/archive.zip                 |
        | side-unit/topic-03/book-a/img/main.png                        |

    Scenario: a Marp talk becomes a page of its own
      Given the demo fixture course
      When the author runs tutors website
      Then a page shall exist at each of these routes:
        | route         |
        | unit-1/talk-2 |
