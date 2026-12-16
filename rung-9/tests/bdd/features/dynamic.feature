Feature: Quizzes, notebooks and whiteboards

  Rung 8's three new kinds, which only a reader running in a browser can draw: a quiz is marked as
  the student answers it, a notebook's cells are laid out from the .ipynb, and a whiteboard is drawn
  by Excalidraw. The static site writes no page for any of them, as upstream (navigation.feature,
  Rule 0019). The minimal course holds one of each, in topic-03.

  These Rules draw the reader's real pages over the published course. The whiteboard's editor is
  Excalidraw in an iframe, which a component test cannot run; these Rules play the iframe's side
  of the messages it exchanges with the page, and tests/e2e/dynamic.spec.ts does the same in a real
  browser.

  @rule-0055 @ears-ubiquitous
  Rule: The reader shall show every question of a quiz's quiz block, with a fenced code block in a question shown as part of that question, as tutors validate reads it.

    Scenario: the minimal course's quiz
      Given the reader has opened "topic-03/quiz-1"
      Then the quiz shall be titled "Variables and values"
      And the quiz shall have 3 questions, answered one at a time
      And question 2 shall show the "js" code "console.log([1, 2, 3].map((x) => x * 2));" as part of its text
      And tutors validate shall find nothing wrong with the quiz

  @rule-0056 @ears-event-driven
  Rule: When a student has answered every question and submits, the reader shall mark the quiz, say the score, and show the right answer beside each of theirs.

    Rationale: a quiz is a formative self-check. Nothing is recorded, upstream or here; leaving the
    page discards the answers. Each option is a native radio button in a group named by its
    question, so a keyboard moves between options with the arrow keys and between controls with Tab
    (tests/e2e/dynamic.spec.ts answers the quiz with the keyboard alone).

    Scenario: two right and one wrong
      Given the reader has opened "topic-03/quiz-1"
      Then Submit shall not be offered until every question is answered
      When the student answers "const", then "[1, 2, 3]", then "False"
      And submits the quiz
      Then the reader shall say "You answered 2 of 3 questions correctly. 67%."
      And question 2 shall mark "[2, 4, 6]" as correct and "[1, 2, 3]" as their answer
      When the student retakes the quiz
      Then no answer shall be chosen

    Scenario: every option is a radio button named by its question
      Given the reader has opened "topic-03/quiz-1"
      Then every option of the question shown shall be a radio button in one group named by the question

  @rule-0057 @ears-ubiquitous
  Rule: The reader shall show a notebook's cells in order: prose rendered, code highlighted with the output saved when it was last run, an exercise as its code, and a solution only when asked, and shall run none of it.

    Rationale: upstream runs an exercise's Python in the page, with Pyodide loaded from a CDN. The
    ladder shows notebooks and runs nothing (docs/the-ports.md).

    Scenario: the minimal course's notebook
      Given the reader has opened "topic-03/notebook-1"
      Then the notebook shall show 6 cells: markdown, code, markdown, exercise, solution, raw
      And the first code cell shall show its saved output "hello" when asked
      And the solution shall be hidden until the student asks for it
      And the notebook's outline shall list "Basics" and "Your turn"
      And nothing on the page shall offer to run code

  @rule-0058 @ears-unwanted
  Rule: If a quiz or a notebook carries HTML, then the reader shall draw it sanitised, with no script, no event handler and no frame from a site the reader does not embed.

    Scenario: a hostile quiz and a hostile notebook
      Given a course whose quiz and notebook carry a script, an event handler and an iframe
      When the reader opens the quiz and the notebook
      Then neither page shall contain a script, an inline event handler or a frame that loads anything
      And the text around them shall still be shown

  @rule-0059 @ears-event-driven
  Rule: When a signed-in student edits a whiteboard, the reader shall save the drawing two seconds after the last change and say so, and shall open it again as saved.

    Rationale: the drawing is saved as its elements alone, as upstream. An image placed on the board
    is one of Excalidraw's files, which the editor does not send and the server stores as none, so
    it is lost on reload. Upstream's fix is an open pull request (#538); docs/the-ports.md says more.

    Scenario: save and reload a personal whiteboard
      Given "student" has opened "topic-03/whiteboard-1"
      When they switch to Edit
      Then the editor shall be given the whiteboard's own drawing
      When they draw a rectangle
      And two seconds pass
      Then the reader shall have saved the rectangle to their personal copy of the whiteboard
      And the reader shall say "Drawing changes saved"
      When they open the whiteboard again and switch to Edit
      Then the editor shall be given the rectangle

    Scenario: an image is not saved
      Given "student" has opened "topic-03/whiteboard-1"
      When they switch to Edit
      And they place an image on the board
      And two seconds pass
      Then what the reader saved shall hold the image's element but not its file

  @rule-0060 @ears-unwanted
  Rule: If the server does not save a whiteboard, then the reader shall say the changes were not saved and keep the drawing open.

    Rationale: the drawing is not rolled back: what the student drew is still in the editor, and
    they are told to export it. A lock change is the case that rolls back (locks.feature, Rule 0036).

    Scenario: the server refuses the save
      Given "student" has opened "topic-03/whiteboard-1"
      And a server that refuses whiteboard saves
      When they switch to Edit
      And they draw a rectangle
      And two seconds pass
      Then the reader shall say "Changes could not be saved. Keep this whiteboard open and export your work."
      And the editor shall still be open

  @rule-0061 @ears-state-driven
  Rule: While nobody is signed in, the reader shall let a whiteboard be drawn on but save nothing, and say so.

    Scenario: an anonymous student edits
      Given nobody is signed in and the reader has opened "topic-03/whiteboard-1"
      When they switch to Edit
      And they draw a rectangle
      And two seconds pass
      Then the reader shall have saved nothing
      And the reader shall say "Sign in to save your edits. Use the export menu to keep a copy."
