# The preferences at rung 6

Until rung 5 every reader saw the same page: one theme, light, in English, with a lab's steps in a
disclosure and no way to see the whole course. This rung lifts the part of the mono-repo reader
that adapts to the person reading. The code is the mono-repo's, lifted and trimmed, as before;
what is worth reading here is where each preference lives, why the messages are carried whole,
how a theme service came to own the icons, and one import the ladder refuses to copy.

## Five preferences, two stores

```text
preference      stored as                         default        written by
theme           localStorage.theme                tutors         themeService.setTheme
light or dark   localStorage.modeCurrent          light          themeService.setDisplayMode
reading width   localStorage.fullWidthReading     standard       themeService.setFullWidthReading
code style      localStorage.codeTheme            auto           markdownService.setCodeTheme
language        the `locale` cookie               en             setLocale
```

A card style is stored too (`localStorage.cardStyle`), as upstream, but nothing on this rung
offers a choice of it: upstream's card-style switcher is not drawn anywhere either.

Every value is read back when the reader starts. The root layout calls `themeService.initDisplay()`,
which reads the theme, the mode, the card style and the width; the code style is read when its
module loads; and the root `load` reads the language from the cookie (`initLocaleFromCookie`),
which the layout puts into `locale`. An `$effect` in the same layout keeps
`document.documentElement.lang` equal to the language, so a screen reader reads French labels
with a French voice.

A stored value is not a trusted one. It may have been written by an older reader, another tab or
somebody at the console. Upstream already falls back to the default for an unknown theme, code
style or language. It kept an unknown mode or card style as stored, so a mode of `purple` was
drawn light while the Appearance switch showed neither Light nor Dark pressed. The ladder's theme
service checks both against the values it offers (a ladder change, and an upstream finding).
Rules 0024 and 0025 hold all five preferences to this: each survives a fresh start, and each
corrupt value starts at its default.

"A fresh start" in a component test is what a reload does to the code: the module cache is
thrown away, the theme service, the code styles and the root load are imported again, and only
storage and cookies are left. The browser suite does the real reload as well.

## Six languages, carried whole

`platform/i18n` is the mono-repo's package unchanged: `t(key)` looks the key up in the current
language, then in English, then gives the key back. English is the catalogue the others follow,
and `MessageKey` is its keys, so asking for a key English lacks does not type-check.

The brief allowed two ways to bring it: only the keys this rung uses, if a test can prove the
catalogues complete and free of unused keys, or the whole catalogue. The ladder carries the
whole catalogue, 433 keys in each of English, French, German, Italian, Spanish and Irish. It is
the simpler of the two. A trimmed copy needs a test that knows every way a key is chosen (most
are literal `t("…")` calls, but the reading-width switch picks its label from a table), and each
later rung would have to grow all six files again as it lifts more of the reader. The whole
catalogue is upstream's six files as they are, and the test it needs is short.

Rule 0022 is that test: there is a catalogue for each supported language, each holds exactly
English's keys with no empty message, and every key the source asks for is in English's
catalogue. Rule 0023 chooses a language and checks that the labels change, the page's `lang`
changes and the choice comes back on a fresh start.

Rung 5's plain English labels became `t()` calls: the breadcrumbs, the lab's step list and
pager, the talk controls, the composite headings, the wall, the card's video link and the footer
message. The footer message is markdown converted to HTML; upstream converts it once, and the
ladder converts it whenever the language changes, so the footer follows the choice without a
reload.

## The theme service owns the icons and the colours

On rung 5 the card icons were a table in `Icon.svelte`, and the type colours a table in
`Card.svelte`. Both now come from `@tutors/themes`, as upstream: `themeService.getIcon(type)` for
the icon, and `loTypeColour(type)` for the colours. The icon set is the mono-repo's Fluent set;
upstream also keeps a Heroicons set that `addIcon` writes to and nothing reads, which is not
lifted. The look changes a little with it, because rung 5's table was Heroicons.

A course can name its own icons for its companions (`properties.yaml` gives the Tutors companion
`mdi:school` in both fixtures). Upstream the course service registers them while it decorates
the course, and to do that `services/course` imports `ui/themes`. That breaks the direction the
ladder's areas keep, `course ← platform ← services ← ui ← apps`, so the ladder does not copy it.
`registerCompanionIcons(course)` lives in `@tutors/themes`, and the reader's course layout calls
it as a course becomes current, before the navigation draws the companions. dependency-cruiser's
`services-import-no-ui` rule fails if a service imports the themes. This is a deliberate
difference from today's mono-repo, and Rule 0027 checks that the reader still draws the course's
own icon.

The theme stylesheets move from rung 5's `ui/themes/mono` into `@tutors/themes/styles`, where
upstream has them, with the four Tutors themes (tutors, classic, dyslexia and high contrast) and
the rules for reduced motion. The rules for the components' own classes move to
`@tutors/ui-components/styles.css`, also as upstream.

## A column for finding your way

On a wide screen the reader now has the mono-repo's course navigation column: the card for
whatever is open, a lab's steps, and the ways into the course (its home, its information, its
tree, the Resources page, the calendar and the source on GitHub) and out of it (the companions).
On a phone the same column opens as a sidebar from the top bar.

A lab's step list moved into the column, so the disclosure above the step is for narrow screens
only. Upstream the column reads the current step from `currentLabStepIndex`, which every run of
the lab's `load` writes. SvelteKit also runs that `load` to preload a link the pointer rests on,
and the pointer is resting on Next just after following it, so the column marked the step after
the one on screen. The ladder's column reads the step from the address instead (a ladder change,
and an upstream finding).

The course tree is the mono-repo's `LoContextTreeView`, a Skeleton tree view. Upstream keys each
node by the learning object's id, which is unique only among siblings: the demo course has three
`unit-1`s, so opening one opened all three, and the page held duplicate element ids. The ladder
keys each node by its position in the tree. A unit's branch was also named "Show or hide
contents: Unit at the Course Root" while drawing "Unit at the Course Root 3"; axe fails a name
that leaves out the visible text, because someone driving the page by voice says what they see.
Both are ladder changes and upstream findings.

The calendar is the course's own `calendar.yaml`. The generator already copies it into
`tutors.json`, and `course/model` turns it into weeks, with the current week marked, when the
course is decorated. There is no `services/time`: that service belongs to Tutors Time, which
arrives at rung 10. The demo fixture gains a four-week calendar with a break week and an
assessment, and Rule 0026 draws it with the clock fixed in its second week.

## Search, and the walls at last

Search comes twice, as upstream: a palette over any page (the Search button, Ctrl+K or `/`) and
the Resources page at `/search/<course id>`, with type filters. Both build a result's link from
the learning object's route and add `?highlight=<words>`; the course layout highlights the words
with the CSS Custom Highlight API and scrolls to the first. The route already carries the course
id, so a course chosen with `?course=` stays chosen, `%2F` and all. Rule 0028 follows every
result back through the route loads in a course published below a path.

Rung 5 drew a wall at its URL and linked it from nowhere; its docs said upstream links the walls
from the course navigation. That was wrong: upstream links them from the Resources page, in a
disclosure under the search box. The ladder follows upstream, and Rule 0029 opens every wall the
page links.

## What the browser checks

The Rules run in the component project. What only a browser has is in
`tests/e2e/preferences.spec.ts`: a real reload with every preference changed, corrupt storage and
a corrupt cookie on arrival, the language changing the page's `lang` and surviving a reload, axe
on seven kinds of page in light, dark and high contrast and on the calendar, the tree and the
Preferences menu, the keyboard through Preferences, the tree, the calendar and the phone's
sidebar with focus returned to the button that opened each, reduced motion stopping transitions,
the themes' stylesheets reaching the page, and search from the words typed to the match
highlighted.

axe found three faults in lifted code: the tree branch's name, described above, and a heading
order on the wall and the search page, where the cards' level-3 titles came straight after the
page's level-1 title. Each page gains a visually hidden level-2 heading. The calendar dialog
first failed on colour contrast, which turned out to be axe measuring it while it faded in; the
suite waits for animations to finish before it asks.

## Deliberately crude, and which rung fixes it

**Preferences live in one browser.** They are in localStorage and a cookie, so a reader who
moves to another machine starts again at the defaults. Rung 7 brought an account, but upstream
keeps preferences in the browser even for a signed-in reader, and so does the ladder.

**The catalogue is bigger than the reader.** About eighty of its 433 keys are used here; the rest
name the lecturer's tools, Tutors Time, the profile and other parts of later rungs. They arrive
before their pages do, so no later rung edits the six files. Rung 7 uses the lecturer's and the
profile menu's, and rung 8 Tutors Live's and presence's. Rung 9 adds no page, so it uses none;
rung 10 uses the rest.

**Some words are still English in every language.** Upstream draws them as literals, so the
ladder does too: the wall links' tooltips, which the course model writes ("All talks in the
course"), the course tree's "Course overview", "Contents" and "items", a note's "On this page",
and the error page. Rung 8 adds upstream's quiz ("Submit", "Retake", the score), the notebook's
"Exercise" and "Show Solution", the whiteboard's toolbar and save messages, the share toggle's
"On" and "Off", and Tutors Live's own name. No rung fixes them; each is an upstream finding.

**"My courses" is still the front door.** It opens the default course, so it leaves a course
chosen with `?course=`. Rung 7 brought the server that keeps a signed-in reader's courses
(`/api/profile`), and kept this door; see `docs/the-server.md`.

**Hidden is still the only rule about who sees what.** Search and the tree leave out what the
author hid, and nothing else. Rung 7 brought locks and roles; see `docs/the-server.md`.

**No guided tour, no seasonal themes, no Tutors Time.** The tour, the festive and Easter themes
and the snow are rung 10's, as is Tutors Time and the time service behind it. The course
navigation's activity group and its links to Tutors apps go with them.

**`CourseTitle` and `TutorsTitle` are not lifted.** Nothing in the mono-repo imports either, so
there is nothing for them to do. If upstream removes them, no rung needs them.

**Icons need the network.** Iconify fetches each icon from its API the first time it is drawn.
The checks run offline, so the component and browser tests draw no icons and check the icon's
name instead. No rung changes this; the mono-repo works the same way.
