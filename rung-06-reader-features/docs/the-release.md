# The release at rung 6

A change is not finished when it is merged. Someone who wants to use this rung needs to know
which version they have, what changed since the last one, and that what they downloaded is what
was built and checked. Rung 1 gave them all three: **a version, a changelog and a tag.** This
rung 2 added **the contract decides the bump**: `release:check` compares `tutors.json`'s schema,
its shape and the rule codes with the last release and refuses a number that understates the
change. Rung 3 added **one workspace, one version**: the packages are released together, as the
rung, and their exports join the contract. Rung 4 added **build once, ship that**: the reader is
built once, checked, and those same bytes are shipped with a manifest of every file. Rung 5
added **test what you ship**: the browser tests run against that archive, served as plain files
the way a host serves them, and the reader's routes join the contract. This rung's idea is
**stored state outlives a release.** The reader now keeps a student's preferences in their
browser, written by one release and read by the next, so the keys it stores, the values it
accepts and the message keys join the contract, and a test checks that what the last release
stored still loads.

## What a release of this rung is

Three things that agree with each other:

1. **A tag**, `rung-06-vX.Y.Z`, on a commit of `main`. The rung is in the tag because ten rungs
   share one repository; the two-digit number sorts.
2. **A GitHub release** on that tag. Its notes are the version's section of `CHANGELOG.md`, and
   it carries the artefacts below with a `SHA256SUMS` file.
3. **A green build of that commit**: `pnpm release:check`, run by the workflow that makes the
   tag.

Nothing is published anywhere else. No npm package, no registry, no deployment.
`package.json` says `"private": true`, and `release:check` refuses a release that does not.

The version lives in one place, the root `package.json`. `tutors --version` prints it, read
from that file, so the program and the release can never disagree about which one it is.

## One workspace, one version

There are twelve `package.json` files now: the root's and one per package. Only the root's version
means anything. The packages are never released on their own, so each says `"version": "0.0.0"`
and `"private": true`, and `tests/architecture/packages.test.ts` fails if one does not. Rule 0068
in `tests/bdd/features/developer/release.feature` states the same requirement.

The alternative, a version per package, is what a library published to npm needs: each package
moves at its own pace and says so. Nothing here is published, and eleven numbers that must be
kept in step would sooner or later disagree. If a package is ever published on its own, it
earns its own version then.

Two smaller things make a release repeatable. `packageManager` in the root `package.json` pins
pnpm to the version CI installs with (`pnpm@11.24.0`), so `pnpm install --frozen-lockfile` here
is the install CI does. And `tutors --version` reads the root `package.json` from inside
`src/apps/cli`, one of two places the code reaches outside its own package, on purpose. The
other is the reader's `vite.config.ts`, which reads the same file to put the version in the
page (below).

| File | What it is for |
|---|---|
| `package.json` | The version, and nowhere else; every package under `src/` says `0.0.0` |
| `CHANGELOG.md` | What each version holds, newest first, in the [Keep a Changelog](https://keepachangelog.com) form. New entries go under `## [Unreleased]` |
| `LICENSE` | MIT, as `package.json` says |
| `tools/release/check.ts` | `pnpm release:check`: is this fit to release? |
| `tools/release/contract.ts` | The contract as it stands, the last release's, and the bump between them |
| `tools/release/stored.ts` | The keys the reader stores in the browser, the values each accepts, and the message keys, read from the code |
| `tools/release/gates.ts` | The tests a release may not ship without, run by name |
| `tests/upgrade/preferences.json` | Preferences in the shape `release:record` writes, for the upgrade test before a first release |
| `tools/release/pack.ts` | `pnpm release:pack`: write what a release carries |
| `tools/release/reader.ts` | Builds the reader once, lists every file in the build, and checks the version is in one place |
| `tools/release/serve.ts` | Serves a built reader, or its archive, as plain files with the single-page app's fallback |
| `tools/release/verify.ts` | `pnpm release:verify`: the browser tests, axe included, against the packed archive |
| `tools/release/record.ts` | `pnpm release:record`: write `reports/released/` after a release |
| `reports/released/` | The last release's contract, committed. Absent until the first release is recorded |
| `tools/release/changelog.ts` | Reads a version's section from `CHANGELOG.md` |
| `tools/release/zip.ts` | Writes a zip that is the same bytes every time, and reads one back |

## What the version promises

A version is a promise about what changed, so the rung has to say what it promises. Rung 1's
contract was the command line and the website it writes; rung 2 added `tutors.json` and the rule
codes; rung 3 added each package's exports; rung 4 added nothing; rung 5 added the reader's URLs.
Rung 6 adds what a student's browser keeps and the words the reader can show:

| The contract includes | A major change is | A minor change is | A patch is |
|---|---|---|---|
| The CLI's commands, and the layout of the site `tutors website` writes | A command removed or renamed; a generated path that moves | A new command or a new page | A fix that changes neither, and any change to documentation or tests alone |
| `tutors.json` and the rule codes | A field removed or retyped; a field made required; a kind or a rule code removed; a course that passed now fails | An optional field, a kind or a rule code added | A description reworded; a rule made milder |
| Each package's public surface, `reports/api-surface.md` | An export removed, or its type changed | An export added | Anything inside a package that changes no export |
| The reader's routes, its folders under `src/apps/reader/src/routes/` | A route removed, or the same words with different parameters | A route added | A parameter renamed, which changes no URL; anything a page shows |
| The preferences the reader stores, `localStorage.theme` or `cookie.locale`, with the values each accepts | A key removed or renamed; a value no longer accepted | A key or an accepted value added | A default changed; how a preference is drawn |
| The message keys, English's catalogue | A key removed or renamed | A key added | A message reworded, in any language |

Every row but the first is checked by `release:check`; the first is still a judgement. Later rungs
add to this table as they add things other people depend on: rung 7's account and database.

## Build once, ship that

Rungs 1 to 3 shipped what the CLI writes. A reader is different: what a person hosts is not the
source but what the build made of it. If the release built the reader twice, once to check and
once to ship, nothing would say the two were the same. So `release:pack` runs the rung's own
`pnpm build:reader` once, checks what it wrote, and packs those files:

| Artefact | What it is |
|---|---|
| `tutors-rung-06-reader-1.0.0.zip` | Every file `pnpm build:reader` wrote to `src/apps/reader/build/`, in a reproducible zip: the pages, scripts and styles, and the demo course the build serves |
| `tutors-rung-06-reader-1.0.0.manifest.json` | The archive's name, the version, and every file in the archive with its size and SHA-256 |

`SHA256SUMS` proves the archive is the one that was built. The manifest goes one step further:
once the archive is unpacked onto a host, each file can be checked against it on its own. It is
the idea of the mono-repo's `release/release-manifest.mjs` (a file that says what a release
carries, each part with its SHA-256) and `release/static-reader-asset.mjs` (the static reader
as a release asset, refused if it has no `200.html`), trimmed to one part.

### The same bytes twice

A checksum of a build only proves something if the build is the same bytes every time. On
rung 4, two builds of the reader, one after the other, differed in two files: `200.html` and
`_app/version.json`. SvelteKit names every build after the moment it ran (`Date.now()`) unless
told otherwise, and writes the name into both. The chunk names, which are hashes of their
contents, were already stable. One setting in `src/apps/reader/vite.config.ts` fixes it:

```ts
const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${rung.name}@${rung.version}`));
const buildName = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 16);
// ...
sveltekit({ ..., version: { name: buildName } })
```

The mono-repo names the build after a hash of the commit; this rung names it after a hash of
the release, which is stable for one version and changes with the next. It is a hash rather than
the version itself so that the version stays in one place in the page (next section). Nothing is
edited after the build: a file that varied would be fixed where it is made, or the build would
not be called reproducible. No absolute path, user name or time is left in the build.
The hash is Web Crypto's, global in Node and in browsers, rather than `node:crypto`: the reader's
package imports no Node builtin, and `vite.config.ts` is part of it.

Rule 0066 packs the rung twice and compares `SHA256SUMS`, so `pnpm check` builds the reader
twice. On this rung that costs about twenty seconds, and it is the check rung 4's idea rests on.

### The version, in one marked place

The reader's footer shows the version it was released as: `Tutors v:1.0.0`. It comes from the
root `package.json`, the same file `tutors --version` reads. `vite.config.ts` defines
`APP_VERSION` from it, and `src/ui/navigation/src/footers/TutorsVersion.svelte` (lifted from the
mono-repo, less its link) shows it after the translated label, inside an element marked
`data-tutors-build="version"`:

```svelte
<p class="footer-version" data-tutors-build="version">{t("footer.version")}{version}</p>
```

The mono-repo's rule, in `checks/build-identity.ts`, is that the version may appear nowhere
else. A person reading the page can quote the version in a bug report, and a comparison of two
builds of different releases knows the one place they are allowed to differ. Two functions in
`tools/release/reader.ts` hold the rule:

- `versionLeaks` reads the files of the build. A page, or any other text file, may carry the
  version only inside the marked element, and the script that renders the marked element must
  carry it: a build with no version in it is refused too. Other scripts are not searched, as in
  the mono-repo. They are compiled code, and a library bundled into them may carry the same
  digits for its own reasons: one in this reader lists a dependency at `^1.0.0`.
- `versionReaders` reads the source instead, which is where a script gets the version from.
  Only three files may use `APP_VERSION` or import the root `package.json`: the CLI, the reader's
  `vite.config.ts` and `TutorsVersion.svelte`.

`release:pack` refuses to pack a build that breaks either, and Rule 0070 checks the build and
the source of the rung as it stands.

## Test what you ship

`pnpm test:e2e` builds the reader and drives Vite's preview server. That tests the source, through
a build of its own, served by a program no host runs. The archive the release ships is a
different build of the same source, and nothing had looked at it in a browser. So:

```bash
pnpm release:pack
pnpm release:verify
```

`release:verify` (`tools/release/verify.ts`) finds `tutors-rung-06-reader-<version>.zip` in
`release-artefacts/`, refuses it unless `SHA256SUMS` lists it with the hash it has, and runs
`pnpm exec playwright test` with `TUTORS_E2E_ARTEFACT` set to it. `playwright.config.ts` reads that
variable: with it, the web server is `node tools/release/serve.ts <archive> --port 4173`, and
nothing is built.

`serve.ts` unpacks the archive (with `unzip` in `zip.ts`, the reverse of what wrote it) and serves
the files from Node's standard library. A path that names a file gets the file; any other path
gets `200.html`, the single-page app's shell, which is what a static host does with adapter-static's
`fallback` and what lets a deep link opened cold reach the router in the browser. It binds to
localhost, answers only GET and HEAD, and never answers from outside the folder. Rule 0072 serves
the packed archive and asks it for a file, a deep link and a path that climbs out.

The browser tests are the same tests, unchanged, so whatever they check of the dev build they now
check of the shipped one: every card followed, a cold deep link, pdf.js and Marp drawing, the
styles applied. One is new, `tests/e2e/version.spec.ts`: on the page as the browser made it, the
release version appears once, inside `data-tutors-build="version"`, and nowhere else.

Playwright needs a browser, and a browser is a download, so `release:verify` is not part of
`release:check`, which needs no network. The release workflow runs it after `release:pack`, as
a step of its own. The mono-repo does the same for its static reader in
`static-reader-release.yml`: build once, then test that build before it is attached.

## Stored state outlives a release

Until this rung the reader kept nothing. Now it keeps five preferences in the student's browser:
the theme, light or dark, the reading width and the code style in `localStorage`, and the
language in a cookie (docs/the-preferences.md). One release writes them and the next reads them.
Rename a key, or stop accepting a value, and the next release quietly forgets what the student
chose: not an error anywhere, just a reader back at its defaults. So what is stored becomes part
of the contract, and a test reads back what the last release stored.

### The preferences, and the message keys, in the contract

`tools/release/stored.ts` reads each preference's accepted values from the code that defines
them, not from a second list:

| Stored as | Accepted values, read from |
|---|---|
| `localStorage.theme` | the `themes` table in `themeService` (`src/ui/themes/src/services/themes.svelte.ts`) |
| `localStorage.modeCurrent` | `displayModes`, in the same file |
| `localStorage.cardStyle` | `cardStyles`, in the same file |
| `localStorage.fullWidthReading` | `"true"` and `"false"`: it is written with `String(full)` |
| `localStorage.codeTheme` | `AUTO_CODE_THEME` and `shikiThemes` (`src/services/course/src/markdown/services/code-themes.ts`) |
| `cookie.locale` | `SUPPORTED_LOCALES` (`src/platform/i18n/src/index.ts`) |

The services cannot simply be imported by a Node script: they are Svelte runes, compiled only
inside a build. So each preference names its file and how to find its values there, and
`upgrade.steps.ts` holds the result to what the running services accept: every value recorded
is stored, the reader started, and the same value must come back.

A table like that can fall behind the code, so `storedKeys` searches the source for every write
to `localStorage` and `document.cookie`. A key stored that the table does not know, or a key the
table knows that nothing stores any more, or values it can no longer find, is a `release:check`
problem at every release, the first included:

```text
release:check: src/platform/i18n/src/index.ts stores cookie.language, which the release contract does not record; add it to PREFERENCES in tools/release/stored.ts
release:check: PREFERENCES in tools/release/stored.ts records cookie.locale, but nothing under src/ stores it; if it is gone, take it out, and the release is a major one
```

One write is not a preference: `initDisplay(theme, mode)` marks a forced theme as applied once,
under the theme's own name. Nothing on this rung calls it that way, and `NOT_PREFERENCES` says
so, by name, with the reason.

The message keys are English's catalogue, `src/platform/i18n/src/messages/en.ts`; Rule 0022
holds the other five languages to exactly its keys. A key removed takes its words away from
whatever asks for it, and a renamed key is a removed one. Courses do not name message keys today,
but the catalogue is carried whole for rungs 7 to 10, and a later rung's page that asks for a key
an earlier release removed shows the key instead of its words.

### The upgrade test

Rule 0075, in `tests/bdd/features/developer/upgrade.feature`, starts the reader on the
preferences the last release recorded, `reports/released/preferences.json`. Every value the
current release still accepts must come back as it was stored, and every other must give way to
its default without an error. Before a first release there is no record, so it reads
`tests/upgrade/preferences.json` instead: the same shape, written once by the real store, with the
theme service, the code styles and the language set to their defaults and to one other value
each. It runs in the component project, where the theme service, the code styles and the root
load run as the reader runs them, over happy-dom's storage and cookie.

The test and the contract are two halves. Drop "dark" from the display modes and the test still
passes: a stored "dark" now starts light, as the reader promises for a value it does not offer.
The contract refuses a minor release for it. Change how a value is read, so that one the last
release wrote can no longer be read at all, and the test fails:

```text
SyntaxError: Unexpected token 'l', "landscape" is not valid JSON
```

### The tests a release may not ship without

`pnpm check` stops a failing test. It does not stop a missing one: delete the test that every
language has every message, or mark it `skip`, and `pnpm check` passes with one test fewer. So
`release:check` runs two tests by name (`tools/release/gates.ts`) and refuses unless each ran
and passed:

- **Every message in all six languages**, Rule 0022's scenario in
  `tests/bdd/steps/preferences.steps.ts`. It is the existing test, run again, not a copy.
- **The offline accessibility checks**, `tests/unit/accessibility.test.ts`. The Svelte compiler
  knows a good part of what axe would find in markup: an image with no alt text, a click handler
  on a `<div>` with no keyboard handler, a role that does not exist. svelte-check prints these as
  warnings and passes. This test compiles every component and fails on any, unless the component
  says why it differs with `<!-- svelte-ignore a11y_… -->`. It also compiles a faulty component
  and expects the warnings, so a quiet result cannot come from a compiler that stopped looking.

Both run in about seven seconds, offline. axe in a browser is the other half of accessibility:
contrast, the accessibility tree, focus. It needs a browser download, so it runs in
`release:verify`, against the archive: every kind of page in light, dark and high contrast, and
the calendar, the tree and Preferences (`tests/e2e/preferences.spec.ts`). Playwright writes a
JSON report as well, and `release:verify` refuses unless the tests whose titles start "axe" ran
and passed.

## The contract decides the bump

The contract at this rung is seven parts, each read from code or reports that are committed and
gated by `pnpm check`:

| Part | Read from | What it says |
|---|---|---|
| The schema | `src/course/types/tutors-json.schema.json` | What a `tutors.json` may hold |
| The shape | `tests/contract/golden/minimal-course.json` | What the generator actually writes: every path, and the JSON types found there |
| The rule codes | `ruleCatalogue` in `@tutors/rules` | What `tutors validate` can say, and how severely |
| The API surface | `reports/api-surface.md` | Every name each package exports, and its type |
| The routes | the folders under `src/apps/reader/src/routes/` with a `+page` file | Every URL the reader answers, as `/lab/[courseid]/[...loid]` |
| The preferences | `tools/release/stored.ts`, from the services that store them | Each key kept in the browser, and the values the reader accepts for it |
| The message keys | `src/platform/i18n/src/messages/en.ts` | Every word the reader can show, by key |

After a release, `pnpm release:record` writes the same seven, and the version, into
`reports/released/`. At the next release `release:check` compares the contract as it stands with
that record, works out the smallest bump each difference needs, and refuses a version that bumps
less, one line per difference:

```text
release:check: schema /$defs/loBase/properties/summary removed: needs a major release, but 1.0.0 → 1.0.1 is a patch
```

| Difference since the last release | Needs |
|---|---|
| A field removed or retyped, in the schema or in what the generator writes | major |
| A field made required; a value removed from an `enum` | major |
| A rule code removed; a rule that now reports an error, so a course that passed now fails | major |
| An export removed, or its line in `api-surface.md` changed | major |
| A route removed, or its words kept with different parameters (`/lab/[courseid]/[...loid]` to `/lab/[courseid]/[loid]`) | major |
| A stored preference removed or renamed; a value it accepted no longer accepted | major |
| A message key removed or renamed | major |
| An optional field or a `$defs` entry added; a value added to an `enum`; a rule code added; an export added; a route added; a preference, an accepted value or a message key added | minor |
| A rule made milder (error to warning) | minor |
| A description or title reworded; anything else that changes none of the above | patch |

A bigger bump than needed is allowed. A version that is not later than the recorded one is
refused. Before the first release there is no record, and `release:check` compares nothing: a
first release at 1.0.0 has nothing to be compatible with.

The comparison of two JSON documents, `jsonDifferences` in `contract.ts`, is lifted from the
mono-repo's generator differential (`tools/scripts/checks/generator-compare.ts`) and trimmed;
deciding what each difference means for a version is this rung's own.

The routes are read from the route folders, `readerRoutes` in `contract.ts`, so there is no second
list to keep in step: a folder holding a `+page` file is a URL, and a `(group)` folder adds nothing
to it. A parameter's name is not part of a URL, so `[courseid]` renamed `[id]` is no change.

## Checking a release

```bash
pnpm release:check
```

It runs `pnpm check`. Since rung 4 that includes building the reader: Rule 0066 packs the
rung twice and compares the sums, and Rule 0070 checks the version in the build. Then it asks
six questions of the rung as it stands, and prints one line for each answer that is no:

- Is the version in `package.json` a release version, `X.Y.Z`?
- Does `CHANGELOG.md` have a section for exactly that version, with something in it, and is it
  the newest section?
- Is there a `LICENSE`, and is it the licence `package.json` names?
- Is the package private?
- Does the contract know every key the reader stores, and is the bump from the last recorded
  release big enough for what changed in it?
- Did the test that every language has every message, and the offline accessibility checks,
  run and pass?

It needs no network, no Docker, no account and no git. Whether the tag `rung-06-vX.Y.Z` is still
unused is the workflow's question, because only the repository on GitHub knows the answer for
certain. The changelog is read in the Keep a Changelog
form (`## [1.0.0] - 2026-12-22`) and in the forms release-please writes
(`## [1.0.0](compare-link) (2026-12-22)`, `## 1.0.0 (2026-12-22)`), because from rung 8 a
program writes this file instead of a person.

## Packing a release

```bash
pnpm release:pack
```

```text
release-artefacts/                             git-ignored
  tutors-rung-06-site-1.0.0.zip                the demo course, built by this rung's tutors website
  tutors-json.schema.json                      the contract, for a reader in another language to validate against
  tutors-rung-06-reader-1.0.0.zip              the reader, built once by pnpm build:reader
  tutors-rung-06-reader-1.0.0.manifest.json    every file in that archive, its size and its SHA-256
  release-notes.md                             the version's changelog section, for the GitHub release
  SHA256SUMS                                   one line per artefact, as sha256sum writes them
```

The folder holds plain files only, and every file but `release-notes.md` and `SHA256SUMS`
itself is listed in `SHA256SUMS`. The workflow checks both before it uploads anything.

Run it twice and `SHA256SUMS` is the same both times. That is the point of it. An ordinary zip
records the time each file was written and the order the disk lists them in, so two archives of
one site differ and a checksum says nothing about what was built. The same is true of the reader:
two builds must be the same bytes before their archive can be (above). `zip.ts` sorts the files, gives
every one the same date, and leaves out anything about the machine. Anyone can check out the tag,
pack it, and compare. Rule 0066 in `tests/bdd/features/developer/release.feature` packs twice and compares.

To check a download, put it beside `SHA256SUMS` and run `sha256sum --check --ignore-missing
SHA256SUMS`.

## How a release is made

A person does the thinking and a workflow does the tagging.

1. **The release pull request**, written by hand. It moves the entries under `## [Unreleased]`
   into a new section, `## [X.Y.Z] - YYYY-MM-DD`, and sets `version` in `package.json` to match.
   Choose X.Y.Z from the table above. Run `pnpm release:check` and `pnpm release:pack` before
   asking for a review.
2. It is reviewed and merged like any other pull request.
3. A maintainer runs the **Release a rung** workflow (`.github/workflows/release.yml`) on `main`
   and picks this rung. The workflow refuses unless it is on `main`, the tag is new and the
   changelog has the version's section; installs from the lockfile; runs `pnpm release:check` and
   `pnpm release:pack`; and stops there on a dry run, which is the default. Otherwise it waits for
   a second maintainer to approve, creates the GitHub release as a draft, uploads the artefacts,
   and publishes it. Publishing creates the tag.
4. **The record.** On the new tag, a maintainer runs `pnpm release:record` and commits
   `reports/released/` in a small pull request of its own. Until that merges, the next release
   is compared with the one before. Once it has merged, `release:check` refuses the released
   version until the next release pull request moves it on. `release:pack` never writes the
   record: packing describes the release being made, recording describes the one that was.

The tag comes last, so a failed build leaves nothing behind. A tag is never moved or deleted: a
bad release is followed by a better one.

The workflow is the same for every rung. What it checks and packs is the rung's own two
scripts, so you can run exactly what it runs, and a later rung can ask for more without the
workflow changing.

## Deliberately crude, and which rung fixes it

**Only part of the contract is checked.** A removed command or a moved page of the generated site
still needs a person to notice; the command line stays a judgement. Rung 7 brings a server and
a database, whose stored data outlives a release as a preference does.

**The preferences are found by pattern.** `stored.ts` finds a stored key by searching the source
for `localStorage.x =`, `localStorage[x] =` and `document.cookie = "x=`. A write through
`setItem`, a helper, or a key built from a variable is not seen, and the values are found by
patterns over the files that define them. The upgrade test holds the values to what the services
accept, and nothing holds the search to every way of writing. Preferences live in one browser
until rung 7 brings the account a preference could belong to.

**A default is not in the contract.** Change the default theme and every student without a stored
theme sees a different reader; the comparison does not notice. It is a judgement, recorded in the
changelog.

**A message's words are not in the contract.** A key kept with different words, in any language,
is no change to the comparison: the words are the reader's to improve. A word that changes its
meaning is still a judgement.

**axe is only in `release:verify`.** The compiler's checks run offline in `release:check`; colour
contrast, the accessibility tree and focus need a browser. Like the rest of `release:verify`,
the release workflow has to call it.

**An export is compared as one line of text.** `api-surface.md` shortens a long signature to 110
characters, so a change past that point is not seen, and any change to a line counts as major,
even one that only widens what a function accepts. The mono-repo keeps a fuller report per
package, gated by `pnpm api-report:check`; the ladder keeps the short one, because a report nobody
reads gates nothing.

**The shape is one course deep.** What the generator writes is read from one golden file, the
minimal fixture. A field only some other course would carry is not seen. The mono-repo runs its
generator differential over a corpus of real courses; the ladder does not.

**The record is committed by hand.** A maintainer has to remember `pnpm release:record` after
each release. From rung 8 a job already runs on every release tag, which is the natural place to
record it; until a rung does, it is a step in the maintainer's list.

**Testing what ships is a separate step.** `release:verify` needs a browser, so `release:check`
cannot run it, and a release made without it is not refused by anything in the rung. The release
workflow has to call it. Rung 9 makes the release carry its evidence, so a missing step shows.

**A route is its folder.** A route kept at the same URL but drawing a different page, or answering
fewer learning objects, is not seen; a route removed behind a redirect from its old URL is still
counted as removed. What a URL means is checked by the browser tests, not by the comparison.

**The test server is not your host.** `serve.ts` answers like the simplest static host. A real one
adds headers, caching and its own idea of case and trailing slashes, and those are not tested.

**The same bytes, on one machine.** Two builds here are the same bytes, and the zip leaves out
everything about the machine. Whether a build on another operating system is identical has not
been shown: a bundler that let a file path or a line ending into a hash would differ there. The
release workflow builds on one kind of machine, so the checksums it publishes are its own.

**The build's name is a hash of the version.** Two builds of different commits at one version
share a name, which SvelteKit uses to notice that a new version has been deployed. A release
always has a new version, so the case only arises between releases.

**The changelog is written by hand.** That is right for now: writing the entries yourself is how
you learn what belongs in one. Rung 8 hands the job to release-please, which reads the commit
messages and opens the release pull request itself.

**No evidence travels with the release.** A green build is claimed, not shown. Rung 9 attaches
the evidence (coverage, mutation scores, a bill of materials and a provenance attestation) to the
release, and rung 10 adds the guard rails: protected tags, a required second person, and a switch
that turns releasing off.
