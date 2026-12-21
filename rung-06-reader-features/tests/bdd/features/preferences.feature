Feature: The reader adapts to its reader

  Until rung 5 every reader saw the same page: one theme, one language, light. Rung 6 lifts the
  mono-repo's preferences: a theme, light or dark, a code style, a reading width and a language.
  Each is a choice the reader makes once and expects to find again, so each is stored in the
  browser and read back when the reader starts.

  A stored value is not a trusted value. It may come from an older reader, another tab or a
  console, so these Rules say what happens when it is not one the reader offers.

  What only a browser can show (axe, the keyboard, reduced motion, a real reload) is in
  tests/e2e/preferences.spec.ts. These Rules are proved through the services and components the
  reader runs, with the browser's storage and cookie standing in for the page's.

  @rule-0022 @ears-ubiquitous
  Rule: The reader shall offer every message in English, French, German, Italian, Spanish and Irish.

    Rationale: `t()` falls back to English, so a missing key never shows a blank, which is why
    nobody would notice one. The catalogues are carried whole from the mono-repo, keys for later
    rungs included; the check is that no language lacks a key English has, none has a key English
    lacks, and every key the reader asks for exists.

    Scenario: the six catalogues
      Given the reader's message catalogues
      Then there shall be a catalogue for each of "en, fr, de, it, es, ga"
      And every catalogue shall hold exactly English's keys, none of them empty
      And every key the reader's source asks `t()` for shall be in English's catalogue

  @rule-0023 @ears-event-driven
  Rule: When a reader chooses a language, the reader shall draw its labels in that language, set the page's language to it, and remember it.

    Rationale: a screen reader picks its voice from the page's `lang`, so French words under
    `lang="en"` are read with English pronunciation. Upstream's root layout sets it from the
    choice; this Rule holds the ladder to that.

    Scenario Outline: choosing <language>
      Given a reader on the default language
      When the reader chooses "<language>"
      Then the reading-width switch shall read "<full>"
      And the page's language shall be "<language>"
      And the reader started again shall choose "<language>"

      Examples:
        | language | full            |
        | fr       | Pleine largeur  |
        | ga       | Leithead iomlán |
        | en       | Full width      |

  @rule-0024 @ears-event-driven
  Rule: When a reader changes a preference, the reader shall keep it when the reader starts again.

    Scenario: every preference, then a fresh start
      Given a reader on the default preferences
      When the reader chooses the "high-contrast" theme, "dark" mode, "landscape" cards, full-width reading and the "nord" code style
      And the reader starts again
      Then the theme shall be "high-contrast" and the page shall say so
      And the mode shall be "dark" and the page shall be dark
      And the card style shall be "landscape"
      And reading shall be full width
      And the code style shall be "nord"

  @rule-0025 @ears-unwanted
  Rule: If a stored preference is not one the reader offers, then the reader shall start with that preference's default.

    Rationale: upstream already did this for a theme and a code style. A display mode or card
    style was kept as stored, so an unknown mode was drawn light while the Appearance switch
    showed neither choice pressed. The ladder fixes that in the theme service.

    Scenario Outline: a stored <preference> of <stored>
      Given a reader whose stored <preference> is "<stored>"
      When the reader starts again
      Then the <preference> shall be "<default>"

      Examples:
        | preference  | stored        | default |
        | theme       | festive       | tutors  |
        | theme       |               | tutors  |
        | mode        | purple        | light   |
        | card style  | hexagonal     | portrait |
        | reading     | maybe         | standard |
        | code style  | not-a-theme   | auto    |
        | language    | xx            | en      |
        | language    | FR            | en      |
