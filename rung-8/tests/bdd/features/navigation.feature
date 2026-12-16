Feature: Follow every card to its own page

  Rung 4's cards were dead ends. Here each one is a link, and the reader has a typed route
  for every kind of page a card can lead to. A URL is `/<kind>/<course id>/<id chain>`, and
  the page is found by looking the whole path up in the course's index, as the real reader
  does.

  That lookup has a known weakness, measured on rung 4: `lo.route` is not unique. A unit
  writes no route of its own and shares its topic's. These Rules are how the reader lives with
  that without changing the published format.

  @rule-0017 @ears-event-driven
  Rule: When a reader follows a card, the reader shall open the page of that card's own learning object.

    Rationale: a lookup by route that silently finds the wrong object, or falls back to the
    course home, still renders a page. Only following every card and checking what arrived
    can tell. A learning object with no card of its own is drawn somewhere else, and the
    table says where; anything outside the table fails. A `github` card's link is the
    `githubid` file as written, as upstream: a full URL leaves the reader, and a bare
    repository id (the fixture's) is the format defect measured on rung 4.

    Scenario Outline: every card in <course>
      Given a published "<course>" course
      When a reader follows every card on every page of the course
      Then each card shall open the page of its own learning object
      And every learning object without a page of its own shall be one of these
        | kind       | why                                                  |
        | unit       | drawn as a panel on the page that holds it           |
        | side       | drawn as a panel beside the topic that holds it      |
        | panelnote  | drawn in place on its topic                          |
        | panelvideo | drawn in place on its topic                          |
        | paneltalk  | drawn in place on its topic                          |
        | podcast    | drawn in place on its topic                          |
        | web        | its card links out of the reader                     |
        | github     | its card carries the repository id from `githubid`   |
        | archive    | its card is a download                               |
      And every step of every lab shall open as that step of that lab

      Examples:
        | course         |
        | minimal-course |
        | demo-course    |

  @rule-0018 @ears-state-driven
  Rule: While a unit shares the route of the page that holds it, the reader shall open that page for the route and draw the unit inside it.

    Rationale: the index is keyed by route and the last writer wins, so the shared route can
    find the unit rather than its topic. Topics are looked up in an index of their own, as
    upstream, so a unit can never hide the page it sits on. A breadcrumb to a unit is such a
    route.

    Scenario Outline: the units of <course>
      Given a published "<course>" course
      When a reader opens the route of every unit
      Then each route shall open the page that holds the unit
      And that page shall draw the unit as a panel

      Examples:
        | course         |
        | minimal-course |
        | demo-course    |

  @rule-0019 @ears-ubiquitous
  Rule: The reader shall offer a page for every page the static generator writes, except a learning object the reader draws in place.

    Rationale: two readers of one file should agree on what the course contains. Where they
    differ, the difference is written down here rather than discovered. The other direction
    has three exceptions from rung 8, and they are upstream's: the static generator writes no
    page for a quiz, a notebook or a whiteboard, which only a reader running in a browser can
    draw (mark a quiz, lay out a notebook's cells, open Excalidraw). Its card for one still
    links to `<id>/index.html`, a page it never writes; that dead link is upstream's too, and
    the last step holds the ladder to it until a rung changes the generator.

    Scenario Outline: <course> against its static site
      Given a published "<course>" course
      And the same course generated as a static site
      When the reader's pages are compared with the static site's
      Then every static page the reader has no page for shall be one of these
        | kind      | why                                                  |
        | unit      | a unit at the course root is drawn on the course home |
        | side      | a side unit is drawn on the course home              |
        | panelnote | drawn in place on its topic                          |
      And every reader page the static site does not write shall be one of these
        | kind       | why                                                       |
        | quiz       | marked by the reader as the student answers               |
        | notebook   | laid out by the reader, cell by cell, from the .ipynb     |
        | whiteboard | drawn by Excalidraw in the reader                         |
      And the static site's card for each of those shall link to a page it does not write

      Examples:
        | course         |
        | minimal-course |
        | demo-course    |

  @rule-0020 @ears-event-driven
  Rule: When a course is chosen with `?course=`, the reader shall keep that course on every page reached by following its links.

    Rationale: rung 4 named the course in the query string, which a link to another page
    drops. Here the front door turns the choice into the course id, and the id is part of
    every route the course writes, so following a link cannot lose it. A course served below
    a path keeps that path as one segment, with its slash written `%2F`.

    Scenario Outline: choosing <choice>
      Given a published "demo-course" course at "<document>"
      When a reader opens "/?course=<choice>"
      Then the reader shall go to "<home>"
      And every card on every page shall keep "<id>" in its address
      And every page those cards open shall come from "<document>" alone

      Examples:
        | choice                                           | document                                         | home                                  | id                            |
        | https://courses.example/demo-course/tutors.json  | https://courses.example/demo-course/tutors.json  | /course/courses.example%2Fdemo-course | courses.example%2Fdemo-course |
        | /demo-course/tutors.json                         | https://reader.example/demo-course/tutors.json   | /course/reader.example%2Fdemo-course  | reader.example%2Fdemo-course  |
        | http://localhost:5173/tutors.json                | http://localhost:5173/tutors.json                | /course/localhost:5173                | localhost:5173                |

  @rule-0021 @ears-unwanted
  Rule: If course content carries script, then the reader shall draw that content without the script.

    Rationale: a course is somebody else's HTML, drawn inside the reader's origin. Every
    `{@html}` of course content goes through the same sanitiser as upstream, which keeps the
    markup a course needs (an embedded video, a table) and drops what would run.

    Scenario: a note, a lab and a topic summary that carry script
      Given a published course whose note, lab and topic carry script
      When a reader opens the topic, the note and the lab
      Then no page shall contain a script element or an event handler
      And every page shall still show the content around the script
