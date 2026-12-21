# The format at rung 2

A Tutors course is a folder. The kind of each learning object is the first part of its folder's
name — there is no registry, no manifest, and nothing in frontmatter that declares it.

## The sixteen kinds this rung renders

A kind is in this rung if rendering it needs nothing but files.

**Composite** — folders that hold other learning objects

| Kind | Folder prefix |
|---|---|
| `course` | the root, identified by `course.md` |
| `topic` | `topic-…` |
| `unit` | `unit-…` |
| `side` | `side-…` |

**Simple** — folders that hold content

| Kind | Folder prefix | What it needs |
|---|---|---|
| `note` | `note-…` | a markdown file |
| `talk` | `talk-…` | markdown, usually a PDF |
| `lab` | `book-…` | numbered markdown steps |
| `tutorial` | `tutorial-…` | markdown, usually a PDF |
| `book` | `book-…` | numbered markdown steps |
| `web` | `web-…` | a `weburl` file |
| `github` | `github-…` | a `githubid` file |
| `archive` | `archive-…` | a `.zip` |
| `podcast` | `podcast-…` | an episode identifier |
| `panelnote` | `panelnote-…` | a markdown file |
| `paneltalk` | `paneltalk-…` | markdown and a PDF |
| `panelvideo` | `panelvideo-…` | a `videoid` file |

`book-` is the one case where the prefix and the kind differ: a `book-` folder becomes a `lab`.
See `getLoType` in `src/course/generator/authoring/resource-builder.ts`.

## The three kinds this rung does not render

| Kind | What it needs that rung 2 has not got |
|---|---|
| `quiz` | someone to mark it — and, later, everyone taking it at once |
| `notebook` | a kernel, and a browser that can run one |
| `whiteboard` | somewhere to keep the drawing between visits |

They are still in the vocabulary. `src/course/model/types/type-utils.ts` lists all nineteen
kinds, and `styles.ts` still carries an icon and a colour for each. This rung is a true subset
of the real model, not a fork of it — so when a later rung adds the machinery, nothing in the
format has to change.

Write a `quiz-…` folder into a course on this rung and the generator will type it correctly and
then have no template to render it with. That is the honest answer, and it is the point.

## Composites nest more freely than most authors use

The usual shape is `course → topic → unit → object`, and most courses never leave it. The
generator imposes far less than that. `tests/fixtures/demo-course/` is built to show it:

| Arrangement | Where to look |
|---|---|
| a **unit at the course root**, with no topic above it | `unit-1/` |
| a **side unit at the course root**, holding topics of its own | `side-unit/` |
| a **topic inside a unit** | `unit-2/topic-05/` |
| a **topic inside a unit inside a topic** | `unit-2/topic-05/unit-1/topic-05-1/` |
| a **topic with learning objects and no units at all** | `side-unit/topic-03/` |

A composite's markdown file can be called anything — `topic.md`, `main-lesson.md`,
`topic-labs.md`, `unit-2.md`. Only the *folder* name decides what a thing is. The markdown file
inside supplies its title and summary.

> **A rough edge worth knowing.** A composite with no image file of its own renders a page
> header with an empty image source — `src="./"`, a broken image in every browser, with the
> build still exiting zero. The published `layout-reference-course` has three of them, on
> exactly the composites that lack a `.png`. Both fixture courses here give every composite a
> picture, which is why requirement 0004 in `tests/bdd/website.test.ts` can assert that every
> image element names a file.

## How a card gets its picture

Three ways, handled in three places. This is the part authors cannot discover from the
outside, so both fixture courses exercise all of it.

| | Convention | Resolved by |
|---|---|---|
| **An image file** | any image in the learning object's own folder — `note.md` beside `note.png`, `introduction.md` beside `introduction.png` | `getImage` / `getImageFile`, `course/generator/authoring/lr-utils.ts` |
| **A lab image** | a lab looks in a child folder called `img` for a file named `main` | `getLabImage` / `getLabImageFile` — a *separate* function, easy to miss |
| **An icon** | frontmatter `icon: { type: emojione:owl, color: warning }`, naming an [Iconify](https://iconify.design) icon | `loadIcon`, `course/model/utils/lo-utils.ts` |

The image is found by *name and type* rather than by convention: `getFileWithType` takes the
first file in the folder whose extension is an image. `png`, `jpg`, `jpeg`, `gif` and `svg` all
count, in either case — and so do `mov` and `mp4`.

**An icon beats an image.** `Card.vto` checks `lo.icon` first and only falls back to the image,
so a learning object carrying both draws the icon. `minimal-course/topic-02-icons/note-icon/`
ships both on purpose; delete the frontmatter and the image appears.

**Images and icons are resolved at different moments.** The image is found while the folder is
read, so `parseCourse` alone has it. The icon is interpreted by the format during
`decorateCourseTree`, which the reading half triggers — so a learning object straight out of
`parseCourse` has `frontMatter.icon` but not yet `icon`.

`properties.yaml` carries icons too, for the course's own navigation: `iconset:` replaces the
default icon for a named link, and each entry under `companions:` carries its own.

## Where the pipeline splits

```text
author folder → course/generator/authoring → Course model → course/generator/site → website
                                      └──── course/types and course/rules (introduced on rung 2)
```

The generator keeps folder parsing and site rendering as internal modules. The course model is
the shared representation between them; the CLI composes the steps. Rung 2 adds the serialized
contract and validation rules under `course/` without changing that generator flow.

## What the format says, in three places

Rung 2 adds `course/types/` and `course/rules/` alongside `course/model/`. The split is by *kind of statement*, not by subject:

| | |
|---|---|
| `model/` | what a course **is** — the vocabulary this program thinks in |
| `types/` | what `tutors.json` **looks like** — the vocabulary other programs read |
| `rules/` | what we will **tell an author** about theirs — V001 to V012 |

All three are claims about courses rather than about rendering, which is why they are one
concern and not three. See `docs/the-contract.md` for the second and third.
