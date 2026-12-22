---
icon:
  type: mdi:help-circle-outline
  color: "#167276"
---

# Why it matters

One page for everyone suits nobody in particular. This rung is about the reader who is not the author.

## What rung 5 left open

At the top of rung 5 every reader saw the same page: one theme, light, in English. A lab's steps sat in a disclosure above the step, there was no way to see the whole course at once, and the walls (every talk, every lab, every note in one place) were drawn at their URLs but linked from nowhere. The routes worked; the reader did not yet care who was reading.

## The problem

A course is read by people who differ in ways an author cannot see:

- **Light and contrast.** Somebody reading late at night wants a dark page. Somebody with low vision needs text at a contrast the default theme does not give, which is why there is a high-contrast theme set to 7:1 or better.
- **Reading.** The dyslexia theme sets the text in OpenDyslexic. A long line is hard to track, so notes and labs keep a comfortable width unless the reader asks for the full panel.
- **Language.** Tutors is used in Ireland and across Europe. Its own words (Preferences, Search, Next, the labels of the navigation) come in six languages, Irish among them.
- **Input.** Not everyone uses a mouse. Every menu, the tree, the calendar and the phone's sidebar has to work by keyboard, and focus has to go back to the button that opened it.
- **Motion.** Some people are made unwell by animation and say so in their operating system. The reader honours that setting.
- **Finding things.** A course of a few hundred pages needs a tree, a calendar and a search, not only a page of cards.

## Why it is harder than it looks

Each preference is simple on its own. The difficulty is what they share.

A preference is a promise kept across visits. The reader writes it to the browser and reads it back on the next visit, and that next visit may be from a newer release of the reader. A stored value is therefore not a trusted value: an older reader, another tab or somebody at the console may have written it. Rung 6 found that the code it lifted kept an unknown light-or-dark value as stored, so a mode of `purple` was drawn light while the switch showed neither choice pressed. The rung's theme service now checks each value against the ones it offers, and Rule 0025 holds eight corrupt values to their defaults.

Languages bring the same kind of problem. `t()` falls back to English when a key is missing, so a missing translation never shows a blank and nobody notices it. Rule 0022 is the check nobody would otherwise make: every catalogue has exactly English's keys.

Accessibility cannot be shown by a unit test. It needs a real browser, a real layout and real colours, which is why axe runs in Playwright on every kind of page in light, dark and high contrast. It found three faults in the code the rung lifted from the mono-repo, each now fixed here and reported upstream.

## What it leaves open

The reader still does not know who you are. Preferences live in one browser, so a student who moves to another machine starts again at the defaults, and nothing can be private to a course. Rung 7 brings an account, a server and a database.

## The release idea

Each rung of the ladder carries one idea about releasing software. Rung 6's is that **stored state outlives a release**: preferences written by the last release must still load in this one, every language must have every message, and the accessibility checks gate the release. The companion topic's last note covers it.
