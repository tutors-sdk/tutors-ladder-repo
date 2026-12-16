Feature: A second application, and one way to Realtime

  Rung 8 adds Tutors Live, the ladder's second application. It is built from the packages the
  reader is built from, and it is the first test of whether those packages really are packages: an
  application that reached into another for what it needed would show that they are not. And it
  adds Realtime, which every page that hears about other people reaches through one port
  (`@tutors/realtime`) and one adapter (`@tutors/realtime-supabase`), so that the budget, the
  backoff and the counting cannot be gone round.

  The layer rules are asked through dependency-cruiser's own API, over the real tree and over probe
  files written to a scratch folder, as data.feature asks them.

  @rule-0062 @ears-ubiquitous
  Rule: Tutors Live shall be built from the shared packages, import nothing of the reader, and keep everything a browser loads in it from reaching a module only a server runs.

    Scenario: the layer rules, and a Live page that breaks each
      Given the layer rules
      Then Tutors Live's source shall break none of them
      And a Live page that imports one of the reader's modules shall break "apps-import-no-other-app"
      And a Live page that imports the reader's server code for Live activity shall break "browser-reaches-no-server-module"
      And a reader page that imports one of Tutors Live's modules shall break "apps-import-no-other-app"

  @rule-0063 @ears-ubiquitous
  Rule: Tutors shall drive Realtime channels only in its Supabase adapter and in the whiteboard editor's shared board, and reach Realtime from every page only through the gateway.

    Rationale: the gateway is where the budget, the jittered rejoin, the refusals and the counts
    live (realtime.feature). A module that opened a channel of its own would have none of them.
    One does, as upstream: the whiteboard editor (static/excalidraw-editor.html, Excalidraw loaded
    in an iframe) joins a shared board's channel with supabase-js itself, so shared drawing has no
    budget or backoff of Tutors' own. docs/the-ports.md lists it among what is deliberately crude.

    Scenario: the source
      Given every source file under src
      Then only the Supabase adapter shall open, subscribe to or remove a Realtime channel
      And the whiteboard editor shall open one only for a shared board
      And only the community package's own gateway module shall make a Realtime gateway
      And the gateway shall fall back to the offline adapter when no Supabase project is configured
