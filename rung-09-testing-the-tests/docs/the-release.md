# The release at rung 9

A change is not finished when it is merged. Someone who wants to use this rung needs to know
which version they have, what changed since the last one, and that what they downloaded is what
was built and checked. Rung 1 gave them all three: **a version, a changelog and a tag.** This
rung 2 added **the contract decides the bump**: `release:check` compares `tutors.json`'s schema,
its shape and the rule codes with the last release and refuses a number that understates the
change. Rung 3 added **one workspace, one version**: the packages are released together, as the
rung, and their exports join the contract. Rung 4 added **build once, ship that**: the reader is
built once, checked, and those same bytes are shipped with a manifest of every file. Rung 5
added **test what you ship**: the browser tests run against that archive, served as plain files
the way a host serves them, and the reader's routes join the contract. Rung 6 added **stored
state outlives a release**: the keys the reader keeps in a student's browser, the values it
accepts and the message keys join the contract, and a test checks that what the last release
stored still loads. Rung 7 added **configuration, migrations and going back**: the environment
variables and the migrations join the contract, a released migration is never edited, the built
server is the artefact, and one route, `GET /version`, says which release, commit and build is
running. Rung 8 added **two applications, one release, written by a program**: Tutors Live is
released beside the reader at one version, with one manifest naming both archives, the Realtime
messages join the contract, and release-please writes the version and the changelog from the
commit messages. This rung's idea is **the release carries its evidence.** Rung 9 tests the
tests: coverage and mutation floors, bundle budgets, the EARS audit and suite health, each held
by a ratchet that only tightens. A release of it carries what those checks measured on the
commit it was built from, each number beside the floor it was held to, with a bill of materials
and a signed record of which workflow built every file. And a floor cannot fall from one release
to the next, even by a route the per-commit ratchet would miss. `src/` is rung 8's, byte for
byte, so everything here is about the tests and the release, not the product.

## What a release of this rung is

Four things that agree with each other:

1. **A tag**, `rung-09-vX.Y.Z`, on a commit of `main`. The rung is in the tag because ten rungs
   share one repository; the two-digit number sorts.
2. **A GitHub release** on that tag. Its notes are the version's section of `CHANGELOG.md`, and
   it carries the artefacts below with a `SHA256SUMS` file.
3. **A green build of that commit**: `pnpm release:check` and `pnpm check:deep`, run by the
   workflow that releases the tag.
4. **The evidence of that build**, carried by the release: what the checks measured
   (`tutors-rung-09-evidence-X.Y.Z.json`), a bill of materials (`sbom.spdx.json`), and a
   provenance attestation for every file in `SHA256SUMS`.

Nothing is published anywhere else. No npm package, no registry, no deployment.
`package.json` says `"private": true`, and `release:check` refuses a release that does not.

The version lives in one place, the root `package.json`. `tutors --version` prints it, read
from that file, so the program and the release can never disagree about which one it is.

## One workspace, one version

There are twenty-nine `package.json` files now: the root's and one per package, four of them a
level deeper (`src/services/identity/connect`, `src/services/identity/sveltekit`,
`src/services/community/realtime` and `src/services/community/realtime-supabase`). Only the root's
version means anything. The packages are never released on their own, so each says `"version": "0.0.0"`
and `"private": true`, and `tests/architecture/packages.test.ts` fails if one does not. Rule 0068
in `tests/bdd/features/developer/release.feature` states the same requirement.

The alternative, a version per package, is what a library published to npm needs: each package
moves at its own pace and says so. Nothing here is published, and twenty-eight numbers that must be
kept in step would sooner or later disagree. If a package is ever published on its own, it
earns its own version then.

Two smaller things make a release repeatable. `packageManager` in the root `package.json` pins
pnpm to the version CI installs with (`pnpm@11.24.0`), so `pnpm install --frozen-lockfile` here
is the install CI does. And `tutors --version` reads the root `package.json` from inside
`src/apps/cli`, one of two places the code reaches outside its own package, on purpose. The
other is the shared Vite configuration, `src/platform/app-config/src/vite.js`, which reads the
same file to put the version in the page, in the line each server logs when it starts, and in
each app's `GET /version` (below). The reader and Tutors Live both build with it, so both carry
the one version.

| File | What it is for |
|---|---|
| `package.json` | The version, and nowhere else; every package under `src/` says `0.0.0` |
| `CHANGELOG.md` | What each version holds, newest first. release-please writes it; on `main` it holds only `# Changelog` until the first release |
| `LICENSE` | MIT, as `package.json` says |
| `tools/release/check.ts` | `pnpm release:check`: is this fit to release? |
| `tools/release/contract.ts` | The contract as it stands, the last release's, and the bump between them |
| `tools/release/stored.ts` | The keys the reader stores in the browser, the values each accepts, and the message keys, read from the code |
| `tools/release/gates.ts` | The tests a release may not ship without, run by name |
| `tools/release/environment.ts` | The environment contract, read for the record, and checked against the code and `.env.example` |
| `tools/release/migrations.ts` | Each migration's SHA-256, and the statements in a new one that the previous release would not survive |
| `tools/release/realtime.ts` | The Realtime messages the reader's server sends Tutors Live, read from `RealtimeMessages`, and every event the code names checked against them |
| `tests/upgrade/preferences.json` | Preferences in the shape `release:record` writes, for the upgrade test before a first release |
| `tools/release/pack.ts` | `pnpm release:pack`: write what a release carries |
| `tools/release/reader.ts` | Builds each app's server once, writes the manifest naming both archives, and checks the version and the build identity are each in one place |
| `tools/release/verify.ts` | `pnpm release:verify`: unpacks both archives and runs the browser tests, axe, sign-in and Live included, against the servers started from them |
| `tools/release/record.ts` | `pnpm release:record`: write `reports/released/` after a release |
| `reports/released/` | The last release's contract, committed. Absent until the first release is recorded |
| `tools/release/changelog.ts` | Reads a version's section from `CHANGELOG.md` |
| `tools/release/zip.ts` | Writes a zip that is the same bytes every time, and reads one back |

## What the version promises

A version is a promise about what changed, so the rung has to say what it promises. Rung 1's
contract was the command line and the website it writes; rung 2 added `tutors.json` and the rule
codes; rung 3 added each package's exports; rung 4 added nothing; rung 5 added the reader's URLs;
rung 6 added what a student's browser keeps and the words the reader can show; rung 7 added what
a deployment sets, what its database has run, and the URLs its server answers; rung 8 added Tutors
Live's URLs and the messages the reader's server broadcasts to it. Rung 9 adds nothing: its
`src/` is rung 8's, so its contract is too.

| The contract includes | A major change is | A minor change is | A patch is |
|---|---|---|---|
| The CLI's commands, and the layout of the site `tutors website` writes | A command removed or renamed; a generated path that moves | A new command or a new page | A fix that changes neither, and any change to documentation or tests alone |
| `tutors.json` and the rule codes | A field removed or retyped; a field made required; a kind or a rule code removed; a course that passed now fails | An optional field, a kind or a rule code added | A description reworded; a rule made milder |
| Each package's public surface, `reports/api-surface.md` | An export removed, or its type changed | An export added | Anything inside a package that changes no export |
| Each app's routes, its folders under `src/apps/reader/src/routes/` and `src/apps/live/src/routes/`, pages and server endpoints alike | A route removed, or the same words with different parameters | A route added | A parameter renamed, which changes no URL; anything a page shows |
| The preferences the reader stores, `localStorage.theme` or `cookie.locale`, with the values each accepts | A key removed or renamed; a value no longer accepted | A key or an accepted value added | A default changed; how a preference is drawn |
| The message keys, English's catalogue | A key removed or renamed | A key added | A message reworded, in any language |
| The environment variables, `src/platform/app-config/src/env-contract.js`, for each app | A variable removed or renamed; a new one an app needs; an optional one now needed; one made public or private | An optional variable added; a needed one made optional; an app that stops reading one | A comment, or a default the code applies |
| The database, `operate/supabase/migrations/` | A new migration that drops, renames, retypes or narrows what the previous release uses | A new migration that only adds | None: a released migration is never edited |
| The Realtime messages, `RealtimeMessages` in `@tutors/community` | An event or a field removed; a field retyped, or made optional or required | An event or a field added | Anything that sends the same fields |

Every row but the first is checked by `release:check`; the first is still a judgement.

## Build once, ship that

Rungs 1 to 3 shipped what the CLI writes. A reader is different: what a person hosts is not the
source but what the build made of it. If the release built the reader twice, once to check and
once to ship, nothing would say the two were the same. So `release:pack` runs the rung's own
`pnpm build:reader` once, checks what it wrote, and packs those files.

Until rung 6 the build was a folder of plain files for any static host. Since rung 7 the reader
has a server, so the build is one: `@sveltejs/adapter-node` writes `src/apps/reader/build/`, and
a host starts it with `node build/index.js`. The server's build leaves out a few packages it
imports at run time (`@supabase/supabase-js` and two the browser-only pages pull in), as
adapter-node always does, so the archive also carries a `package.json` naming them, each at the
version this rung's lockfile installed. A host unpacks the archive, runs `npm install` in it, sets
the variables in `.env.example`, and starts the server.

From rung 8 Tutors Live is a second server, built the same way by `pnpm build:live` into
`src/apps/live/build/`, and shipped the same way, with its own `package.json`. The two apps are
built from the same packages at the same commit and released at one version, so the release
packs both, each from its one build.

| Artefact | What it is |
|---|---|
| `tutors-rung-09-reader-1.0.0.zip` | `build/`, every file `pnpm build:reader` wrote: the server, the pages, scripts and styles, and the demo course it serves; and `package.json`, the packages the server imports at run time |
| `tutors-rung-09-live-1.0.0.zip` | The same for Tutors Live, from `pnpm build:live` |
| `tutors-rung-09-1.0.0.manifest.json` | The release: its version, whether it is a prerelease, the Node it needs, and each archive with its size and SHA-256 and every file inside it, with its size and SHA-256 |

`SHA256SUMS` proves each archive is the one that was built. The manifest goes further. It is one
file that says what the release carries, so a host taking the reader and Live from one release
can check they belong together, and once an archive is unpacked each file can be checked on its
own. It is lifted from the mono-repo's `release/release-manifest.mjs`: parts sorted by name, each
with its asset and its SHA-256, `prerelease` read from the version, and a release refused when
two parts share a name or an archive. The mono-repo's also names the tag, the commit and each
part's download URL. Those are left out here, because the tag does not exist yet when a rung
packs (below) and the same commit must pack the same bytes. The mono-repo ships its servers as
container images instead; containers stay at rung 10.

### The same bytes twice

A checksum of a build only proves something if the build is the same bytes every time. On
rung 4, two builds of the reader, one after the other, differed in two files: `200.html` and
`_app/version.json`. SvelteKit names every build after the moment it ran (`Date.now()`) unless
told otherwise, and writes the name into both. The chunk names, which are hashes of their
contents, were already stable. On this rung the name is set in the shared Vite configuration,
`src/platform/app-config/src/vite.js`, beside the version it is made from:

```js
const buildName = createHash('sha256').update(`${rung.name}@${rung.version}`).digest('hex').slice(0, 16);
// ...
sveltekit(createSvelteKitOptions({ version: { name: buildName }, ...svelteOptions }))
```

The mono-repo names the build after a hash of the commit; this rung names it after a hash of the
release, which is stable for one version and changes with the next. It is a hash rather than
the version itself so that the version stays in one place in the page (next section). Nothing is
edited after the build: a file that varied would be fixed where it is made, or the build would
not be called reproducible. No absolute path, user name or time is left in the build: the build's
date is the one the release gives it (below), not the clock's.

Rule 0066 packs the rung twice and compares `SHA256SUMS`, so `pnpm check` builds both apps
twice. On this rung that costs about PACKTIME, and it is the check rung 4's idea rests on. Each
pack runs in a process of its own, so the test runner stays free to answer while the servers
build.

### The version, in one marked place

The reader's footer shows the version it was released as: `Tutors v:1.0.0`. So does Live's: both
draw the same shell, `TutorsShell`, and so the same footer. It comes from the
root `package.json`, the same file `tutors --version` reads. The shared Vite configuration
defines `APP_VERSION` from it, and `src/ui/navigation/src/footers/TutorsVersion.svelte` (lifted
from the mono-repo, less its link) shows it after the translated label, inside an element marked
`data-tutors-build="version"`:

```svelte
<p class="footer-version" data-tutors-build="version">{t("footer.version")}{version}</p>
```

The mono-repo's `@tutors/app-config` takes `APP_VERSION` from each app's own `package.json`,
because each of its apps is released on its own. A rung is released as one, with its version at
the root, so on the ladder it reads the root's, found by looking upwards for
`pnpm-workspace.yaml` (lifted from the mono-repo, which does the same to find its `.env`). Each
server logs the same version in the line it writes when it starts, so a running app and its logs
agree with the release. There is one mechanism for both apps, not one each.

The mono-repo's rule, in `checks/build-identity.ts`, is that the version may appear nowhere
else. A person reading the page can quote the version in a bug report, and a comparison of two
builds of different releases knows the one place they are allowed to differ. Two functions in
`tools/release/reader.ts` hold the rule:

- `versionLeaks` reads the files of the build. A page, or any other text file, may carry the
  version only inside the marked element, and the script that renders the marked element must
  carry it: a build with no version in it is refused too. Other scripts are not searched, as in
  the mono-repo. They are compiled code, and a library bundled into them may carry the same
  digits for its own reasons. The archive's `package.json` says `0.0.0`, as every package inside
  the rung does.
- `versionReaders` reads the source instead, which is where a script gets the version from.
  Only nine files may use `APP_VERSION` or import the root `package.json`: the CLI, the shared
  `vite.js`, and for each app the `app.d.ts` that declares the name, the `hooks.server.ts` that
  logs it and `GET /version`; and `TutorsVersion.svelte`.

`release:pack` refuses to pack a build that breaks either, and Rule 0070 checks both builds and
the source of the rung as it stands.

## Test what you ship

`pnpm test:e2e` builds the reader and drives Vite's preview server, then starts the same build a
second time with sign-in on. That tests the source, through a build of its own. The archive the
release ships is a different build of the same source. So:

```bash
pnpm release:pack
pnpm release:verify
```

`release:verify` (`tools/release/verify.ts`) finds `tutors-rung-09-reader-<version>.zip` and
`tutors-rung-09-live-<version>.zip` in `release-artefacts/`, refuses either unless `SHA256SUMS`
lists it with the hash it has, unpacks each, and runs `pnpm exec playwright test` with
`TUTORS_E2E_ARTEFACT` and `TUTORS_E2E_LIVE_ARTEFACT` set to the unpacked folders.
`playwright.config.ts` reads them, and nothing is built:

- the anonymous tests run against the archive's `build/index.js`, started as a host starts it,
  with `PORT`, `HOST` and `ORIGIN` set and nothing else;
- the signed-in tests run against the archive's handler, started by
  `node tools/dev-signed-in.ts --built --build-dir <folder>/build` behind the stand-in GitHub and
  the persistence stub, as `pnpm test:e2e` starts the source's build;
- the Live tests run against Live's archive's `build/index.js`, started on port 4175 and reading
  the same persistence stub, so a student followed from the reader into Live is followed through
  the two servers the release ships.

A host installs the packages the archive's `package.json` names. `release:verify` does not
install anything: it unpacks each archive inside its app's `node_modules`
(`node_modules/.tutors-release/`), where those packages already are, from the same lockfile,
and where Node looks for them. No database is needed: the signed-in tests write to the
persistence stub, in memory, as they always have.

Until rung 6 the archive was served as plain files by `tools/release/serve.ts`. A server needs no
such stand-in, so rung 7 removed it, and Rule 0072 says each archive is started as a host would
start it.

The browser tests are the same tests, so whatever they check of the dev build they now check of
the shipped one: every card followed, a cold deep link, pdf.js and Marp drawing, the styles
applied, sign-in, locks, the security headers, and the client bundle holding no secret (which now
reads the archive's `build/client/`, not the source's). `tests/e2e/version.spec.ts` checks, on the
page as the browser made it, that the release version appears once, inside
`data-tutors-build="version"`, and that `GET /version` answers the version, the commit and the
build date while nothing else the browser is sent carries the commit or the date; and the same
of Live, on its own port.

Playwright needs a browser, and a browser is a download, so `release:verify` is not part of
`release:check`, which needs no network. It is a step of its own, after `release:pack`, on a
machine with Chromium installed (`pnpm exec playwright install chromium`).

## Stored state outlives a release

Until rung 6 the reader kept nothing. Since then it keeps five preferences in the student's browser:
the theme, light or dark, the reading width and the code style in `localStorage`, and the
language in a cookie (docs/the-preferences.md). This rung adds a sixth: whether a signed-in
browser shares presence. One release writes them and the next reads them.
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
| `localStorage.share` | `"true"` and `"false"`, as `tutorsConnectService` writes them (`src/services/identity/connect/src/services/connect.svelte.ts`) |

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

Five writes are not preferences, and `NOT_PREFERENCES` says so, by name, with the reason.
`initDisplay(theme, mode)` marks a forced theme as applied once, under the theme's own name, and
nothing calls it that way. Two arrived with sign-in on rung 7:
`localStorage.loginCourse` holds the course a sign-in started from while the browser is at GitHub,
and is removed when it comes back; and `localStorage.courseVisits` keeps an anonymous reader's
course list as JSON. The second does outlive a release, but its values are course ids, not a set
to compare, and its shape is `CourseVisit`'s, which `reports/api-surface.md` holds: change it and
the export changes, which needs a major release. Two arrived with presence on rung 8:
`localStorage.tutorsTimeId` is a random id for the browser, any value accepted; and
`localStorage.sentiment` is written when a student picks a mood and never read back, because the
reader takes the mood from the student's stored status.

The message keys are English's catalogue, `src/platform/i18n/src/messages/en.ts`; Rule 0022
holds the other five languages to exactly its keys. A key removed takes its words away from
whatever asks for it, and a renamed key is a removed one. Courses do not name message keys today,
but the catalogue is carried whole for rungs 8 to 10, and a later rung's page that asks for a key
an earlier release removed shows the key instead of its words.

### The upgrade test

Rule 0075, in `tests/bdd/features/developer/upgrade.feature`, starts the reader on the
preferences the last release recorded, `reports/released/preferences.json`. Every value the
current release still accepts must come back as it was stored, and every other must give way to
its default without an error. Before a first release there is no record, so it reads
`tests/upgrade/preferences.json` instead: the same shape, written once by the real store, with the
theme service, the code styles, the language and the sharing choice set to their defaults and to
one other value each. It runs in the component project, where the theme service, the code styles
and the root load run as the reader runs them, over happy-dom's storage and cookie. The sharing
choice is read when a student signs in, so the test signs one in, as the layout does, and reads
the choice the reader takes before it asks the server anything.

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

## Configuration, migrations and going back

A static reader is the same files wherever it is hosted. This rung's reader is a server, and a
server is configured where it runs: a GitHub OAuth app, a Supabase project and a session secret,
set as environment variables. Its database is changed by migrations, and a database that one
release migrated is the database the next release starts on. Both outlive a release, as a
student's preferences do, and both can break it without a test failing anywhere.

### The environment contract

`src/platform/app-config/src/env-contract.js` lists every variable an app reads through
`$app/env`, and for each app that reads it whether a deployment needs it (`required`, or
`signed-in`: needed unless `PUBLIC_ANON_MODE=TRUE`) or may leave it out (`optional`), and whether
it is public. Each server already reads it at start, to log one error naming every variable its
deployment lacks. Now
`release:record` writes it into `reports/released/environment.json`, and the next release is
compared with it:

| Change since the last release | Needs | Why |
|---|---|---|
| A variable removed or renamed | major | A deployment sets the old name; the new release never reads it |
| A new variable a deployment must set, or an optional one made needed | major | The new release does not start properly on the old configuration |
| A variable made public, or private | major | A public variable is read in the browser; moving it changes where a deployment sets it |
| A new optional variable, or a needed one made optional | minor | The old configuration still works |
| An app that stops reading a variable | minor | A variable set and not read breaks nothing |

Each app is judged on its own. `PUBLIC_SUPABASE_URL` is `signed-in` for both; were Live to start
reading a variable that only the reader read before, Live's deployments would lack it, so that is
a major change even though the variable is not new.

The table is read as text by `tools/release/environment.ts`, as `stored.ts` reads the theme
service, so that a test can change a copy of it and compare; a unit test holds the reading equal to
the table the apps import.

`release:check` also runs the environment check at every release, the first included, lifted
from the mono-repo's `tools/scripts/checks/env-contract.ts` and trimmed. It refuses if
`.env.example` has no `NAME=` line for a variable the contract declares, if the code reads a
variable through `$app/env` that the contract does not declare, or reads a private one as public,
or if the contract declares a variable no code reads. It reads `.env.example` only, never a real
`.env`: the question is whether the variables are written down for the person who deploys, not
what one machine has set.

```text
release:check: src/apps/reader/src/lib/server/mail.ts reads PRIVATE_SMTP_URL, which the environment contract does not declare: add it to src/platform/app-config/src/env-contract.js
release:check: .env.example has no PRIVATE_COURSE_HOSTS= line
```

### Migrations, and going back

`operate/supabase/migrations/` holds the files that change the database, applied in name order.
A database has run every migration of the release it runs, and at the next release runs only the
new ones. While a new release rolls out, some servers still run the old one on the migrated
database; if the new one is rolled back, the old one runs on it again. Going back is possible
only if every migration leaves the previous release working. Two rules follow, both kept by
`release:check` against the record (`tools/release/migrations.ts`):

1. **A released migration is never edited, renamed or removed.** `release:record` keeps each
   file's name and SHA-256 in `reports/released/migrations.json`. A database that ran the old
   text will never run the new one, so an edit would reach fresh databases only, and two
   databases of one release would differ. `release:check` refuses it whatever the version, and
   says to put the change in a new migration.
2. **A new migration that removes or narrows something needs a major release.** Dropping or
   renaming a table or a column, changing a column's type, making a column `NOT NULL`, adding a
   `NOT NULL` column with no default, dropping an index, a policy, a function, a view or a
   schema, and truncating a table all break, or may break, the previous release reading or
   writing what it used to. A new migration that only adds (a table, a nullable column, a column
   with a default, an index, a policy) is minor.

```text
release:check: migration 20270101000000_drop_sentiment.sql line 1 drops column tutors-connect-users.sentiment, which the previous release may still use: needs a major release, but 1.0.0 → 1.1.0 is a minor
```

The statement patterns are lifted from the mono-repo's `tools/scripts/checks/migrations.ts`
(`splitStatements` and `readStatement`, which know comments, quoted strings and dollar-quoted
bodies), trimmed of its claims file, its `contract-for` header and its rules about file names.

The way to make a destructive change without a major release is the mono-repo's
expand and contract: one release adds the new column beside the old and stops using the old one;
a later release drops it. The check cannot tell that the release before has stopped using the old
column, so the drop still asks for a major release, and that is a judgement a person makes with
the changelog in front of them.

### One route answers the build

`GET /version` answers what is running:

```json
{"app":"tutors-reader","version":"1.0.0","revision":"3f2a…","built":"2026-12-22T18:04:11Z","clock":"system"}
```

Tutors Live answers the same on its own `GET /version`, as `"app":"tutors-live"`: the same
version, commit and date, because both builds are made by one pack from one commit.

The routes (`src/apps/reader/src/routes/version/+server.ts` and
`src/apps/live/src/routes/version/+server.ts`) and `versionEndpoint` in `@tutors/runtime` are
lifted from the mono-repo. The mono-repo reads the commit and the date from
the running server's environment, which its container image sets when it is built. A rung's
release is an archive, so here they are written into the build: `@tutors/app-config` reads
`GIT_SHA` and `SOURCE_DATE_EPOCH` (seconds since 1970, the reproducible-builds convention) from
the build's environment and defines them as `BUILD_REVISION` and `BUILD_DATE`. Without them both
are `unknown`, so a build on a laptop, and the two packs inside `pnpm check`, are still the same
bytes every time. A release is meant to be built with `GIT_SHA` set to the tagged commit and
`SOURCE_DATE_EPOCH` to that commit's time (`git log -1 --format=%ct`); then anyone who builds the
same commit the same way gets the same archive. The release workflow has to set them: one that
does not still releases, and its `/version` says `unknown`.

The mono-repo's rule is that nothing else answers the commit or the date, so a comparison of two
builds masks one route rather than chasing a commit through every page and header. It is held
three times here:

- in the source: only `vite.js`, `build-identity.js`, and each app's `app.d.ts` and `/version`
  route may name them (`identityReaders` in `reader.ts`), so a second route that answers the
  commit is refused;
- in the build: `release:pack` refuses a build of either app in which the commit or the date is
  anywhere but the server's own code, `build/server/`, which no browser is sent, or is not there
  at all;
- in a browser: `tests/e2e/version.spec.ts`, run against the archives by `release:verify`, reads
  each app's `/version`, then loads its home page and checks that nothing it was sent, headers
  included, carries them.

Rule 0081 holds all three.

## Two applications, one release

Tutors Live is built from the reader's packages and imports none of the reader
(`apps-import-no-other-app`), so the two can be deployed apart; the reader's server publishes each
learning event over Realtime, and Live listens (docs/the-ports.md). They are still one release:
one version, one tag, one changelog, one manifest. A version names a pair that was built and
tested together, and there is no table of which reader works with which Live to keep.

Deployed apart, though, they are not upgraded at the same moment. For a while a Live tab of the
last release, open in a lecturer's browser, reads the events this release's server sends. A field
it reads that has gone, or changed its type, breaks it; a field it does not know it ignores. So
the messages join the contract, as the routes and the environment did.

### The Realtime messages, in the contract

The messages are read from the source, so there is no second list to keep in step.
`RealtimeMessages`, in `src/services/community/src/types.svelte.ts`, names each event and the type
it carries:

```ts
export interface RealtimeMessages {
  "lo-event": LoEvent;
}
```

The server's one publish is typed by it (`live-activity.server.ts`), and
`tools/release/realtime.ts` reads it with the TypeScript parser, opening each type declared in
the same file into its fields: `LoEvent` is `LoRecord`, and `LoRecord`'s `user` is a `LoUser`,
so the record holds `user.fullName` as well as `courseId`. `release:record` writes the result to
`reports/released/realtime.json`:

| Change since the last release | Needs |
|---|---|
| An event removed | major |
| A field removed; a field's type changed; a field made optional, or required | major |
| An event or a field added | minor |

```text
release:check: realtime event lo-event no longer carries user.sentiment: needs a major release, but 1.0.0 → 1.1.0 is a minor
```

Two checks keep the interface honest. `release:check` refuses an event the code sends or listens
for that `RealtimeMessages` does not name: an event string in a publish, a send, an `events: [...]`
list or an `event:` field, in a file that imports `@tutors/realtime` (Rule 0084). And
`tests/contract/realtime.test.ts` builds the fullest event the server accepts, through
`parseLiveActivity`, the function that copies field by field what may reach a broadcast, and
holds its fields and their types to the contract's. A field the server starts to send without
the interface saying so, or one the interface names and the server drops, fails there first.

The mono-repo has no contract for its Realtime messages; this one is written new.

## Written by a program

Until rung 7 a person wrote the release pull request: moved the changelog entries under a new
heading, chose the number, set it in `package.json`. From rung 8
[release-please](https://github.com/googleapis/release-please) does. On every push to `main` it
reads the commit messages since the last release of this rung, and keeps one pull request open,
titled `chore: release rung-09 1.1.0`, that sets the version in `package.json` and writes the
version's section at the top of `CHANGELOG.md`. Merging that pull request is the decision to
release. release-please then tags the merge commit `rung-09-v1.1.0` and makes a draft GitHub
release, and the release workflow checks out the tag, runs `release:check`, `check:deep` and
`release:pack`, attaches the artefacts and their evidence, and publishes. How to set it up, and what to click, is the maintainer's
runbook, [docs/releasing.md](../../docs/releasing.md).

It reads **Conventional Commits**: a commit message that starts with a type, an optional scope in
brackets, and a summary, such as `feat(rung-09): a mutation floor for the presence route` or
`fix(rung-09): the fuzz test's seed is printed when it fails`. The type says what kind of
change it is. `feat` is something new, `fix` is something put right, and `docs`, `test`,
`refactor`, `perf`, `build` and `revert` are what they say; `chore` and `ci` change nothing a
user of the rung would notice. A `!` after the type, or a `BREAKING CHANGE:` line in the body, says
the change breaks something that worked.

Each type maps to a bump: a breaking change is major, a `feat` is minor, anything else that
counts is a patch. Pull requests are squash-merged, so the pull request's title is the one commit
`main` gets, and a check on every pull request holds its title to the form. A commit counts for a
rung when it touches the rung's folder; one that touches two rungs counts for both. The changelog
section lists the commits by type, under headings such as Features and Fixes, each linked to its
commit.

### Two bumps, and why both

release-please's bump comes from what people wrote about their changes. The contract's bump
comes from what changed. They are asked separately, and they can disagree. Say a pull request
titled `fix(rung-09): tidy the presence payload` drops `sentiment` from `LoUser`. release-please
reads `fix` and proposes 1.0.1. On the release pull request, `release:check` reads the contract:

```text
release:check: realtime event lo-event no longer carries user.sentiment: needs a major release, but 1.0.0 → 1.0.1 is a patch
```

The Check workflow fails on the release pull request, and the release does not happen until the
version is right. The fix is to say what the change is: a commit with `!` or a `BREAKING CHANGE:`
line, after which release-please proposes 2.0.0. Editing the version in the release pull request
by hand does not last, because release-please rewrites its branch on the next push. So the
program writes the number, and the contract checks it: a mislabelled commit is caught before
anything is tagged. The other way round is allowed. A `feat` with no change to the contract still
gets its minor release, because a bigger bump than needed is never refused.

### The changelog on `main`

release-please writes `CHANGELOG.md`, so on `main` the file holds only its heading until the
first release:

```text
# Changelog
```

There is no `## [Unreleased]` section to collect entries in; the commits are the entries. That
means `pnpm release:check` on `main`, between releases, says:

```text
release:check: CHANGELOG.md has no section for 1.0.0; release-please writes it in the release pull request (docs/releasing.md)
```

That is expected, and it is the only line it should print there. `main` is not what is released:
the release pull request is, and on that branch the section is there. `release:check` and
`release:pack` read the heading forms release-please writes, `## 1.0.0 (2026-12-22)` for a first
release and `## [1.1.0](compare-link) (2026-12-22)` after it, as well as the Keep a Changelog form
of rungs 1 to 7, and need no `[Unreleased]` section. To see the rung as the release pull request
will see it, add a section by hand, run the checks, and take it out again:

```bash
printf '# Changelog\n\n## 1.0.0 (2026-12-22)\n\n### Features\n\n* the release carries its evidence\n' > CHANGELOG.md
pnpm release:check && pnpm check:deep && pnpm release:pack
git checkout CHANGELOG.md
```

### One changelog, two apps

The reader and Live share the rung's one changelog. release-please can group its entries by
scope, which would put each app's changes under its own heading: commits scoped
`feat(reader): …` and `feat(live): …`, and in the workflows owner's `release-please-config.json`
a `changelog-sections` entry per type, or a changelog type that shows the scope, so the section
reads **Features** with `reader:` and `live:` before each line. That is a change to the root
configuration and to the pull request title check (which would then need to accept `reader` and
`live` as scopes for rungs 8 and 9), so it is noted here for whoever owns the workflows, not made
from the rung. Today a commit is scoped by rung, `feat(rung-09): …`, and the summary says which
app.

## The release carries its evidence

A release that says "the build was green" asks to be believed. Rung 9 has more to show than most:
coverage and mutation floors, bundle budgets, an audit of every requirement's wording and a lint of
the suite itself (docs/the-assurance.md). So the release carries what they measured.

### What the evidence holds

`release:pack` writes `tutors-rung-09-evidence-1.0.0.json` beside the archives, and lists it in
`SHA256SUMS`. It holds, for the commit being released: the coverage of the whole suite and of each
package, from `coverage/coverage-summary.json`, which `pnpm check` writes; each mutated module's
score, from `reports/mutation/mutation.json`, which `pnpm check:deep` writes; each app's gzipped
JavaScript, CSS and largest chunk, measured from the client half of the builds this pack has just
shipped; whether the floors still hold against the last release's (next section); and the counts of
the EARS audit and of suite health. Every number sits beside the floor or budget it was held to,
and every section names the file it was read from and the check that wrote it, so a reader can
find where a number came from and run the same check again.

The pack gathers; it does not measure again. `pnpm check` has measured coverage minutes before,
and `check:deep` the mutation scores; running either a second time would double the release for
the same numbers. So `release:pack` refuses to start if either report is missing, and refuses to
finish if any number in them is below its floor or over its budget: the checks should already have
stopped such a release, and a file showing a failure is not evidence of a release. For a trial on
a machine that has not run `check:deep`, `pnpm release:pack --without-deep` packs without the
mutation report, and the file says `"complete": false` and names what is missing. The file holds
no time and no machine, so the same reports give the same bytes, and two packs still give the same
`SHA256SUMS`.

### Floors that only rise, from one release to the next

`pnpm check:ratchets` refuses a pull request that lowers a floor, raises a budget or adds a known
finding, compared with the commit before it. Between two releases there are many commits, and the
check holds each against its parent. One merged with the check overridden, or a floors file
rewritten in two steps that each looked like a tidy-up, and the release is made with a looser
floor than the last one, and nothing says so. So `release:record` now also writes
`reports/released/floors.json`, the floors, budgets and known findings the release was made with,
and `release:check` compares the rung's with it by the same rules (`tools/release/floors.ts`, using
the ratchet check's comparison and `lib/ratchet.ts`):

```text
release:check: lowered: reports/mutation-floors.json files/src/course/quiz/services/quiz-score.ts 99 -> 90, looser than 1.0.0 was released with; floors only go up, budgets down, and known findings only shrink
```

A looser floor is refused whatever the version. A major release says what a user may no longer
rely on; it says nothing about how well the code is tested.

### `check:deep` gates the release, not the pull request

`pnpm check` runs on every pull request: the types, the layers, dead code, the ratchets, the whole
suite with coverage, and the packages. `pnpm check:deep` adds the seeded property tests, mutation
testing over thirteen modules, a build of both apps and the bundle budget. It needs nothing a
GitHub runner lacks: Node, the lockfile's packages and a few CPUs. No browser, no Playwright, no
Docker and no network beyond the install. But it takes between seven and twelve minutes on a developer's machine, most of
it Stryker running the tests again for each mutant, and a pull request that waited that long for
every change would be one nobody wanted to open. So it gates the release: the release job runs it
after `release:check` and before `release:pack`, and the pack refuses without its report. A change
that weakens a mutation score is caught at the release that would carry it, not at its own pull
request. That is the trade, and docs/the-assurance.md says how to run it sooner.

### A bill of materials

A software bill of materials lists every package a release contains, with its version and its
licence, in a form a program can read. Ours is `sbom.spdx.json`, in SPDX's JSON form. The release
job makes it after `release:pack`, with Syft, from the rung's folder and its lockfile, adds it to
the artefacts and appends its line to `SHA256SUMS`. The rung does not make it, because a bill of
materials made by the thing it describes is a weaker witness than one made by a tool beside it.

It answers the question a security advisory asks: "does this release contain the affected
version?" Without it, someone running the reader would have to unpack the archive, find the
`package.json` and the lockfile it came from, and resolve them by hand. With it, a scanner reads
one file. It is not a proof that the packages are safe, only an honest list of them.

### Provenance

A checksum says the file you have is the file that was published. It does not say who built it,
or from what. A provenance attestation does: a statement, signed with a short-lived certificate
that GitHub issues to the workflow run, that this file, by its SHA-256, was built by this workflow
of this repository from this commit. The release job makes one for every file `SHA256SUMS` lists
(`actions/attest-build-provenance`), and GitHub keeps them with the repository.

What it rules out is a file that came from anywhere else: a maintainer's laptop, a fork's
workflow, or an archive swapped after the build. Nobody holds a key that could sign one by hand,
because the certificate exists only inside the run. What it does not rule out is a bad commit: the
attestation is honest about what was built, not about whether it should have been. That is what
the checks, and the evidence of them, are for.

### Checking a download

```bash
gh release download rung-09-v1.0.0 --repo tutors-sdk/tutors-ladder-repo --dir rung-09-v1.0.0
cd rung-09-v1.0.0
sha256sum -c SHA256SUMS
gh attestation verify tutors-rung-09-reader-1.0.0.zip --repo tutors-sdk/tutors-ladder-repo \
  --signer-workflow tutors-sdk/tutors-ladder-repo/.github/workflows/release-please.yml
```

`sha256sum -c` says every file is the one `SHA256SUMS` names. `gh attestation verify` says this
repository's release workflow built it. Then the evidence file says what the checks measured of
that build, and the bill of materials what it is made of. The runbook,
[docs/releasing.md](../../docs/releasing.md), has the same commands for the other rungs.

## The contract decides the bump

The contract at this rung is ten parts, rung 8's, each read from code or reports that are committed and
gated by `pnpm check`:

| Part | Read from | What it says |
|---|---|---|
| The schema | `src/course/types/tutors-json.schema.json` | What a `tutors.json` may hold |
| The shape | `tests/contract/golden/minimal-course.json` | What the generator actually writes: every path, and the JSON types found there |
| The rule codes | `ruleCatalogue` in `@tutors/rules` | What `tutors validate` can say, and how severely |
| The API surface | `reports/api-surface.md` | Every name each package exports, and its type |
| The routes | the folders under `src/apps/reader/src/routes/` and `src/apps/live/src/routes/` with a `+page` or a `+server` file | Every URL each app and its server answer, as `/lab/[courseid]/[...loid]` or `/api/me` for the reader and `live:/[courseid]` for Live |
| The preferences | `tools/release/stored.ts`, from the services that store them | Each key kept in the browser, and the values the reader accepts for it |
| The message keys | `src/platform/i18n/src/messages/en.ts` | Every word the reader can show, by key |
| The environment | `src/platform/app-config/src/env-contract.js` | Each variable a deployment sets, how much each app needs it, and whether it is public |
| The migrations | `operate/supabase/migrations/` | Each migration the database runs, with the SHA-256 of its text |
| The Realtime messages | `RealtimeMessages` in `src/services/community/src/types.svelte.ts` | Each event the reader's server broadcasts, and every field it carries with its type |

After a release, `pnpm release:record` writes the same ten, and the version, into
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
| An environment variable removed or renamed, or made public or private; a new one a deployment must set; an optional one now needed | major |
| A new migration that drops, renames, retypes or narrows what the previous release uses | major |
| A Realtime event or field removed; a field retyped, or made optional or required | major |
| An optional field or a `$defs` entry added; a value added to an `enum`; a rule code added; an export added; a route added; a preference, an accepted value or a message key added; an optional environment variable added; a new migration that only adds; a Realtime event or field added | minor |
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
to it. A parameter's name is not part of a URL, so `[courseid]` renamed `[id]` is no change. From
rung 7 a folder holding a `+server` file is a URL too: the server's routes live in the same
folders as the pages (`/actor`, `/api/me`, `/api/presence`, `/api/live/activity`, `/version` and
the rest), so they joined the contract with no new code but that one pattern. From rung 8
Live's folders are read the same way, and each of its routes is recorded after `live:`
(`live:/`, `live:/[courseid]`, `live:/version`), so a route of Live's and one of the reader's at
the same path are two routes.

One change is refused whatever the version: a migration the last release recorded that has been
edited, renamed or removed (above).

## Checking a release

```bash
pnpm release:check
```

It runs `pnpm check`. Since rung 4 that includes building the reader, and on this rung Live:
Rule 0066 packs the rung twice and compares the sums, Rule 0070 checks the version in both
builds, and Rule 0081 the commit and the date. On this rung `pnpm check` also runs the ratchets
and the coverage floors (docs/the-assurance.md). Then it asks nine questions of the rung as it
stands, and prints one line for each answer that is no:

- Is the version in `package.json` a release version, `X.Y.Z`?
- Does `CHANGELOG.md` have a section for exactly that version, with something in it, and is it
  the newest section?
- Is there a `LICENSE`, and is it the licence `package.json` names?
- Is the package private?
- Does the contract know every key the reader stores, is every migration the last release
  recorded unchanged, and is the bump from the last recorded release big enough for what changed
  in the contract?
- Do the environment contract, the code and `.env.example` agree?
- Does `RealtimeMessages` name every Realtime event the code sends or listens for?
- Is every floor, budget and list of known findings at least as tight as the last release's?
- Did the test that every language has every message, and the offline accessibility checks,
  run and pass?

It needs no network, no Docker, no account and no git. It does not run `check:deep`, which gates
the release in a step of its own (above). It never looks at tags: from rung 8 the
release workflow runs it on the tag release-please has just made, and whether a tag is new is the
repository's question, not the rung's. The changelog is read in the forms release-please writes
(`## 1.0.0 (2026-12-22)`, `## [1.1.0](compare-link) (2026-12-22)`) and in the Keep a Changelog
form of rungs 1 to 7 (`## [1.0.0] - 2026-12-22`). On `main`, between releases, the changelog
question is the one that says no, and should be the only one (above).

## Packing a release

```bash
pnpm release:pack
```

```text
release-artefacts/                             git-ignored
  tutors-rung-09-site-1.0.0.zip                the demo course, built by this rung's tutors website
  tutors-json.schema.json                      the contract, for a reader in another language to validate against
  tutors-rung-09-live-1.0.0.zip                Tutors Live's server, built once by pnpm build:live, with its package.json
  tutors-rung-09-reader-1.0.0.zip              the reader's server, built once by pnpm build:reader, with its package.json
  tutors-rung-09-1.0.0.manifest.json           both archives, and every file in each, with sizes and SHA-256s
  tutors-rung-09-evidence-1.0.0.json           what the checks measured, against the floors (above)
  release-notes.md                             the version's changelog section, for the GitHub release
  SHA256SUMS                                   one line per artefact, as sha256sum writes them
```

The folder holds plain files only, and every file but `release-notes.md` and `SHA256SUMS`
itself is listed in `SHA256SUMS`. The workflow checks both before it uploads anything, then adds
`sbom.spdx.json` and its line, and checks again. It needs `coverage/coverage-summary.json` from
`pnpm check` and `reports/mutation/mutation.json` from `pnpm check:deep`, and refuses without them;
`pnpm release:pack --without-deep` packs a trial whose evidence says it is incomplete.

Run it twice and `SHA256SUMS` is the same both times. That is the point of it. An ordinary zip
records the time each file was written and the order the disk lists them in, so two archives of
one site differ and a checksum says nothing about what was built. The same is true of each app:
two builds must be the same bytes before their archive can be (above). `zip.ts` sorts the files, gives
every one the same date, and leaves out anything about the machine. Anyone can check out the tag,
pack it, and compare. Rule 0066 in `tests/bdd/features/developer/release.feature` packs twice and compares.

To check a download, put it beside `SHA256SUMS` and run `sha256sum --check --ignore-missing
SHA256SUMS`, or `sha256sum -c SHA256SUMS` with every file there (above).

The pack gives the build the commit and the date `GET /version` answers from `GIT_SHA` and
`SOURCE_DATE_EPOCH` in its own environment, and `unknown` without them. The release workflow is
to set both before `pnpm release:pack`: `GIT_SHA` to the commit being released and
`SOURCE_DATE_EPOCH` to that commit's time, `git log -1 --format=%ct`. Packed without them, the
archive is still the same bytes every time, and `/version` says `unknown`.

## How a release is made

A program writes the release pull request, a person merges it, and a workflow does the rest.
[docs/releasing.md](../../docs/releasing.md) is the runbook; this is the outline.

1. **Changes reach `main`** as squash-merged pull requests with Conventional Commit titles, such
   as `feat(rung-09): …`.
2. **release-please keeps the release pull request**, `chore: release rung-09 X.Y.Z`, up to date
   on every push: the version in `package.json` and the section in `CHANGELOG.md`, chosen from
   the commits. The Check workflow runs `pnpm check` on it, and `release:check` refuses a version
   smaller than the contract needs (above), so a release pull request that understates its change
   cannot go green.
3. It is reviewed and merged like any other pull request.
4. **release-please tags the merge commit** `rung-09-vX.Y.Z` and makes a draft GitHub release
   with the section as its notes.
5. **The release job** checks out the tag, installs from the lockfile, and runs `pnpm
   release:check`, then `pnpm check:deep`, then `pnpm release:pack`, which gathers the evidence.
   It checks `SHA256SUMS`, makes the bill of materials and adds it, checks again, attests every
   file `SHA256SUMS` lists, attaches the artefacts to the draft and publishes it.
6. **The record.** On the new tag, a maintainer runs `pnpm release:record` and commits
   `reports/released/`, the contract and now the floors, in a small pull request of its own, titled `chore(rung-09): …` so it
   starts no release. Until that merges, the next release is compared with the one before.
   `release:pack` never writes the record: packing describes the release being made, recording
   describes the one that was.

The order differs from rungs 1 to 7: there the tag came last, once the artefacts were built, so a
failed build left nothing behind. Here the tag comes first, made by release-please when the pull
request merges, and the artefacts follow. A tag is still never moved or deleted: a bad release is
followed by a better one.

Rung 9's job is rung 8's with three steps added: `check:deep` before the pack, and the bill of
materials and the attestation after it. What it checks and packs is still the rung's own scripts,
so you can run exactly what it runs, except the two steps that need GitHub: Syft can be run by
hand, and an attestation can only be made inside a workflow run.

## Deliberately crude, and which rung fixes it

What rung 10 adds to the release, in short: release-please acts as the project's own GitHub App,
so its pull requests start their checks; the artefacts wait for a second maintainer, who did not
start the run, to approve in the `release` environment; the tags are protected by rulesets; and
release candidates are built before the release they lead to. Each is below, with what it fixes.

**The release pull request does not start its own checks.** release-please opens it with the
workflow's default token, and GitHub starts no workflow for a pull request that token opened. So
neither Check nor the title check runs on it, and the protection on `main` waits for checks that
never start. A maintainer has to close the pull request and reopen it, which is a person's action
and starts them. Rung 10 gives release-please its own GitHub App, whose pull requests start the
checks on their own.

**The tag exists before the artefacts.** release-please tags the merge commit, then the release
job builds and attaches. If the job fails, the tag is there with a draft release and nothing
attached; the runbook says to leave the draft unpublished, say so in its notes, and release a fix.
Rungs 1 to 7 built first and tagged last. Rung 10 makes the release wait for a second maintainer
before anything is built or attached, and protects the tags.

**The evidence believes the reports it finds.** `release:pack` reads the coverage summary and the
mutation report that are on disk, and nothing in them names the commit they were measured on. In
the release job they were written minutes before, on the same checkout, so they are the tagged
commit's. On a laptop a report from last week would be gathered just the same. Only the job's
packs are attested, which is what makes its evidence worth more than anyone else's; tying each
report to a hash of the tree it measured would close the gap, and no rung does yet.

**`check:deep` is not run on pull requests.** A change that lowers a mutation score passes its own
pull request and is refused at the release, by which time it may sit under other changes. The
mono-repo also runs mutation testing over every module each night, so the news arrives the next
morning rather than at the release; that run arrives at rung 10. Until then the ladder keeps one
place for the deep checks, the release, so that their cost is paid once and the place is plain.

**Some of the evidence is a count, not a result.** The EARS audit and suite health say how many
findings the baseline still allows, and that no new one appeared; they do not show the
requirements or the tests themselves. Coverage is a percentage of lines run. The file says what
was measured and against what, and how much that is worth is docs/the-assurance.md's subject.

**`release:verify` is still not in the job.** The browser tests against the shipped archives need
Chromium (`pnpm exec playwright install --with-deps chromium`) and about a minute, and the release
job does not run them, so the evidence has nothing to say about them. A release made without them
is not refused by anything in the rung.

**The bill of materials lists the folder, not the archive.** Syft reads the rung's folder and its
lockfile, so the list is every package the workspace installs, test tools included, not only the
ones each archive carries. It errs towards listing too much, which is the safer way to be wrong.

**No release candidates.** A release goes from the release pull request straight to a published
version; there is no `1.1.0-rc.1` to try first. `release:check` refuses a version that is not
`X.Y.Z`, and the manifest's `prerelease` is always false. Rung 10 builds release candidates.

**The Realtime messages are read from one interface.** `realtime.ts` reads `RealtimeMessages` and
the types declared beside it. A type from another package, `IconType` from `@tutors/model`, is
recorded by its name, so a field added to or removed from inside it is not seen. A string that
used to hold a number is a string either way. The topic names, `tutors-all-course-access` and a
course's id, are not in the record: rename one and a Live tab of the last release listens to a
channel nobody publishes to, and nothing here says so. And a Live tab that drops a field it does
not need is still told the change is major. What a receiver tolerates is a judgement the
comparison does not make.

**One changelog for two apps.** A commit says which rung it changes, not which app, so the section
lists the reader's changes and Live's together, and a host who runs only one reads both. Grouping
them by scope is a configuration change for the workflows owner (above).

**Only part of the contract is checked.** A removed command or a moved page of the generated site
still needs a person to notice; the command line stays a judgement. So does the data in the
database: a migration that keeps every column but rewrites what is in them passes every rule here.

**A migration is judged by its text.** `migrations.ts` reads the SQL of a new migration for the
statements that remove or narrow something, and the record for edits to old ones. That is a rule
about text, not a proof that the previous release runs on the migrated database. It does not see
what a statement inside a `DO` block or a function does, a `CHECK` constraint the old release's
writes would fail, a changed default the old release relied on, a policy that now refuses what it
used to allow, or a migration that drops something the previous release never used and so would
have been safe. And nothing starts the previous release on the new database to find out. The
mono-repo does: its release harness applies the deployed release's migrations to a throwaway
Postgres, then the candidate's, and runs the old release against it, in Docker. That is rung 10's,
with the rest of operations; `pnpm check` here needs no Docker.

**Going back is a rule, not a rehearsal.** Nobody rolls a release back here, so the claim that
one could is only as good as the rule above. A migration that the rule passes and that still
breaks the old release is found in production.

**The environment contract is read by pattern, and the code as one.** `environment.ts` reads the
contract's table as text, one variable to a line, and the code's reads of `$app/env` by pattern:
a variable read some other way (`process.env`, or a name built at run time) is not seen. The code
of both apps is read together, so Live reading a variable the table declares only for the reader
is not caught by this check; the server's own check at start says so, in its log. Only
names, levels and public or private are compared: a default the code applies when a variable is
unset can change without a word. The mono-repo also checks each app's Kubernetes configuration
and the service key's value; those arrive with deployment, at rung 10.

**The preferences are found by pattern.** `stored.ts` finds a stored key by searching the source
for `localStorage.x =`, `localStorage[x] =` and `document.cookie = "x=`. A write through
`setItem`, a helper, or a key built from a variable is not seen, and the values are found by
patterns over the files that define them. The upgrade test holds the values to what the services
accept, and nothing holds the search to every way of writing. Preferences still live in one
browser: the account this rung brings keeps a course list, not preferences.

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
each release. A job already runs on every release tag, which is the natural place to record it;
until a rung does, it is a step in the maintainer's list.

**Testing what ships is a separate step.** `release:verify` needs a browser, so `release:check`
cannot run it (above).

**A route is its folder.** A route kept at the same URL but drawing a different page, or answering
fewer learning objects, is not seen; a route removed behind a redirect from its old URL is still
counted as removed. A server route's methods and bodies are not compared either: take `PUT` away
from `/api/me`, or rename a field it accepts, and the folder is still there. What a URL means is
checked by the browser tests and `tests/security/routes.test.ts`, not by the comparison.

**The archives are not started as a host starts them, quite.** `release:verify` starts each
archive's server on this machine, behind no proxy, with the packages its `package.json` names taken from
the rung's own install rather than from an `npm install` in the archive. The archive pins those
packages, not their own dependencies, and carries no lockfile, so an install on a host may
resolve different versions underneath them; that is not tested. Nor is TLS, a proxy's headers,
or a real database: the signed-in tests write to the persistence stub.

**`/version` believes the build's environment.** It answers whatever `GIT_SHA` and
`SOURCE_DATE_EPOCH` said when the archives were built, and nothing checks that they name the
commit that was built. The release job has to set them, as the tagged commit and its time; one
that does not still releases, and both apps' `/version` say `unknown`. The browser test looks for the commit on the home page and what it loads; the
mono-repo's `build-identity.ts` also probes the error page, the health and metrics routes and
every static file. Containers, health checks and metrics are rung 10's.

**The same bytes, on one machine.** Two builds here are the same bytes, and the zip leaves out
everything about the machine. Whether a build on another operating system is identical has not
been shown: a bundler that let a file path or a line ending into a hash would differ there. The
release workflow builds on one kind of machine, so the checksums it publishes are its own.

**The build's name is a hash of the version.** Two builds of different commits at one version
share a name, even now that the build knows its commit, which SvelteKit uses to notice that a new version has been deployed. A release
always has a new version, so the case only arises between releases.

**The changelog is only as good as the commit titles.** release-please writes what the titles
say. A vague title makes a vague entry, and a change made in a `chore` commit is not in the
changelog at all. The contract catches a title that understates a change to what it records; it
cannot catch one that misdescribes a change it does not record, such as a page that now looks
different.
