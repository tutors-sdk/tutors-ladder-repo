Feature: Build a course into a website

  A Tutors author runs one command in a course folder and gets a site. The interesting part is
  not the happy path — it is what the program does when it cannot finish, and what it does with
  the parts of a course that are easy to get silently wrong.

  A `Rule:` title *is* one requirement, written so a person can review it. The scenarios
  beneath it are the proof. Every title here holds exactly one "shall", names the system doing
  the shall-ing, and begins with the EARS pattern its tag declares. The real Tutors repository
  has 466 of these and a linter that checks their shape; rung 1 has six and checks them by eye.

  @rule-0001 @ears-event-driven
  Rule: When static generation fails, tutors shall write a diagnostic to stderr, exit non-zero and leave the course assets uncopied.

    Rationale: a half-written html/ folder that looks complete is worse than no folder at all.
    An author would publish it.

    Scenario: generation fails part-way
      Given a course folder containing course.md
      When static generation fails
      Then the program exits 1
      And a diagnostic naming the incomplete build is written to stderr
      And no assets are copied

  @rule-0002 @ears-event-driven
  Rule: When course.md is absent from the target folder, tutors shall write a diagnostic to stderr and exit non-zero without writing any output.

    Rationale: a folder that is not a course is refused, not guessed at.

    Scenario: run outside a course
      Given a folder with no course.md
      When the author runs tutors website
      Then the program exits 1
      And nothing is parsed

  @rule-0003 @ears-event-driven
  Rule: When the target folder holds a valid course, tutors shall write a site to html/ and exit zero.

    Scenario: the minimal course
      Given the minimal fixture course
      When the author runs tutors website
      Then the program exits 0
      And html/index.html exists

  @rule-0004 @ears-event-driven
  Rule: When a learning object provides an image file or an icon, tutors shall name that picture in every image element it writes for the learning object.

    Rationale: a card with an empty src renders as a broken image in every browser, and the
    build still exits zero. Nothing else in the pipeline notices.

    Note: a composite with no image file of its own does produce such an element. The published
    layout-reference-course has three. Both fixture courses therefore give every composite a
    picture, so this rule stays provable.

    Scenario: images, icons, and a lab's img/main
      Given the demo course, which uses image files, Iconify icons and a lab image
      When the author runs tutors website
      Then every image element in the site names a file
      And the picture named in frontmatter is drawn as an icon
      And the lab's card picture comes from its img folder

  @rule-0005 @ears-event-driven
  Rule: When a course nests units, side units and topics in any arrangement, tutors shall build a page for each at the path its folders describe.

    Rationale: most authors use topic/unit/object and assume that is the only shape. A unit can
    sit at the course root, a side unit can hold topics, and a topic can sit inside a unit
    inside a topic. Nothing in the generator cares.

    Scenario: the demo course
      Given a unit, a side unit and a topic at the course root
      And a topic nested three composites deep
      When the author runs tutors website
      Then each has a page at the path its folders describe

  @rule-0006 @ears-event-driven
  Rule: When a course references a PDF, an archive or an image, tutors shall copy that file into the built site at the path the page refers to.

    Scenario: the demo course's talk, tutorial and archive
      Given the demo course
      When the author runs tutors website
      Then the talk's PDF, the tutorial's PDF and the archive's zip are present in html/
