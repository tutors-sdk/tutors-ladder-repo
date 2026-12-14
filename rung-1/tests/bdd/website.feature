Feature: Build a course into a website

  A Tutors author runs one command in a course folder and gets a site. The interesting part is
  not the happy path — it is what the program does when it cannot finish, and what it does with
  the parts of a course that are easy to get silently wrong.

  Rule: A failed build never leaves a site behind

    EARS: When static generation fails, the tutors program shall write a diagnostic to stderr,
    exit non-zero, and not copy the course assets.

    Rationale: a half-written html/ folder that looks complete is worse than no folder at all.
    An author would publish it.

    Example: generation fails part-way
      Given a course folder containing course.md
      When static generation fails
      Then the program exits 1
      And a diagnostic naming the incomplete build is written to stderr
      And no assets are copied

  Rule: A folder that is not a course is refused, not guessed at

    EARS: When course.md is absent from the target folder, the tutors program shall write a
    diagnostic to stderr and exit non-zero without writing any output.

    Example: run outside a course
      Given a folder with no course.md
      When the author runs tutors website
      Then the program exits 1
      And nothing is parsed

  Rule: A course of files alone builds into a site

    EARS: When the target folder holds a valid course, the tutors program shall write a site to
    html/ and exit zero.

    Example: the minimal course
      Given the minimal fixture course
      When the author runs tutors website
      Then the program exits 0
      And html/index.html exists

  Rule: Every card shows the picture its learning object provides

    EARS: When a learning object provides an image file or an icon, the generated site shall
    reference that picture by name, and shall emit no image element whose source names no file.

    Rationale: a card with an empty src renders as a broken image in every browser, and the
    build still exits zero. Nothing else in the pipeline notices.

    Note: a composite with no image file of its own does produce such an element. The published
    layout-reference-course has three. Both fixture courses therefore give every composite a
    picture, so this rule stays provable.

    Example: images, icons, and a lab's img/main
      Given the demo course, which uses image files, Iconify icons and a lab image
      When the author runs tutors website
      Then every image element in the site names a file
      And the picture named in frontmatter is drawn as an icon
      And the lab's card picture comes from its img folder

  Rule: Composites nest freely, and the built site follows the folders

    EARS: When a course nests units, side units and topics in any arrangement, the tutors
    program shall build a page for each at the path its folders describe.

    Rationale: most authors use topic/unit/object and assume that is the only shape. A unit can
    sit at the course root, a side unit can hold topics, and a topic can sit inside a unit
    inside a topic. Nothing in the generator cares.

    Example: the demo course
      Given a unit, a side unit and a topic at the course root
      And a topic nested three composites deep
      When the author runs tutors website
      Then each has a page at the path its folders describe

  Rule: Every asset a course references is copied beside the page that references it

    EARS: When a course references a PDF, an archive or an image, the tutors program shall copy
    that file into the built site at the path the page refers to.

    Example: the demo course's talk, tutorial and archive
      Given the demo course
      When the author runs tutors website
      Then the talk's PDF, the tutorial's PDF and the archive's zip are present in html/
