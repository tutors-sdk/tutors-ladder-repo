Feature: Build a course into a website

  A Tutors author runs one command in a course folder and gets a site. The interesting part is
  not the happy path — it is what the program does when it cannot finish.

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

    Example: the demo course
      Given the fixture course
      When the author runs tutors website
      Then the program exits 0
      And html/index.html exists
