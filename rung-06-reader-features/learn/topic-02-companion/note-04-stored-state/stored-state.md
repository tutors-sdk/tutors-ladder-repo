---
icon:
  type: mdi:database
  color: "#6B49A5"
---

# Stored state outlives a release

A value written to a browser today will be read by whichever release of the program arrives next. That makes its key and its shape part of the program's contract.

## State the program does not control

Most of a web application's state lives in memory and dies with the page. Some is kept on purpose, in `localStorage`, a cookie or IndexedDB, so the program can read it back on the next visit. This rung keeps five preferences that way: four in `localStorage` (`theme`, `modeCurrent`, `fullWidthReading`, `codeTheme`) and the language in a `locale` cookie.

Once a value is stored, the program no longer owns it. It sits in the visitor's browser, and the next release must cope with whatever is there:

- a value an **older release** wrote, in a format this one has since changed;
- a value a **newer release** wrote, if a visitor goes back to an older one;
- a value **another tab** wrote, or that somebody typed into the console;
- **nothing at all**, on a first visit or after the visitor cleared their data.

A server can migrate its database in one step. Nobody can migrate every visitor's browser; the program can only read what it finds and decide what to do.

## Read defensively

The rule that follows is simple: a stored value is input, and input is validated. Read it, check it against the values the program offers, and fall back to a default if it is not one of them. Never let one bad value stop the page from starting.

This rung found where its lifted code did not do that. An unknown light-or-dark value was kept as stored, so the page was drawn light while the switch showed neither choice pressed. The theme service now checks the mode and the card style against its own lists, and Rule 0025 starts the reader with eight corrupt values and checks each preference comes up at its default.

## Keys are a contract

Because the next release reads what this one wrote, the names of the keys and the meaning of their values are an interface, as much as a URL or a schema. Renaming `modeCurrent` would not crash anything. Every returning reader would quietly lose their choice, and no test of a single release would notice.

The ladder's release design states this for rung 6: the release contract includes stored preference keys and message keys, and *a stored preference that no longer loads* is a major change. Where a change cannot be avoided, the safe pattern is to read both the old and the new form for at least one release, write only the new one, and remove the old reader later.

## Checking it at release

The release idea for this rung is that **stored state outlives a release**, and the release itself should prove it rather than rely on care:

- **Preferences written by the last release still load in this one.** In outline: write the values the previous release stored, start the current reader over them, and expect every preference to come back.
- **Every language has every message**, so a release cannot ship a catalogue that has fallen behind (Rule 0022 today).
- **The accessibility checks gate the release**, because a theme change that breaks contrast is a regression a visitor sees.

The rung's `docs/the-release.md` is where the contract is written down, and `pnpm release:check` is the command that runs these checks before a version is tagged; `pnpm release:pack` makes the artefact that is released. The detail of each belongs to those documents, not this note.

## Read further

- WHATWG, *HTML Living Standard*, the section on Web Storage.
- IETF, RFC 6265, *HTTP State Management Mechanism* (cookies).
- Martin Kleppmann, *Designing Data-Intensive Applications* (2017), chapter 4, on encoding and evolution: backward and forward compatibility.
- Tom Preston-Werner, *Semantic Versioning 2.0.0* (semver.org).
