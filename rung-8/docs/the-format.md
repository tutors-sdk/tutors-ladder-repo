# The format at rung 3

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

## The three kinds only the reader draws

| Kind | Folder | Holds | What drawing it needs |
|---|---|---|---|
| `quiz` | `quiz-…` | a markdown file with a fenced `quiz` block | something to mark the answers |
| `notebook` | `notebook-…` | a markdown file and a Jupyter `.ipynb` | something to lay out its cells |
| `whiteboard` | `whiteboard-…` | a markdown file and an `.excalidraw` drawing | Excalidraw, and somewhere to keep edits |

Until rung 8 these were typed and then dropped: the vocabulary in `src/course/types/kinds.ts`
listed all nineteen kinds, and the contract only the sixteen a rung could draw. From rung 8 the
builder writes all three into `tutors.json` (a notebook carries its cells, a whiteboard the address
of its drawing), the schema declares them, `tutors validate` checks a quiz's questions exactly as
the reader reads them (V013 and V014), and the reader has a page for each. The minimal course holds
one of each, in `topic-03/`.

The static site still writes no page for them, as upstream's does not: a quiz is marked, a
notebook laid out and a whiteboard drawn by the reader running in a browser. Its card for one still
links to a page it never writes, which is upstream's too; `navigation.feature` (Rule 0019) holds
the ladder to that and says why.

A quiz block looks like this. Questions are separated by `---`, an answer is counted from 0, and a
question or an option may hold a fenced code block:

````markdown
```quiz
title: Variables and values
---
question: Which keyword declares a variable that cannot be reassigned?
options:
  - var
  - let
  - const
correct: 2
---
question: A `let` variable can be read before the line that declares it.
type: true-false
correct: false
```
````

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
> picture, which is why Rule 0004 in `tests/bdd/features/website.feature` can assert that every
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

```
your folder          a Course                 a website
     │                   │                        │
     └── authoring/ ─────┤                        │
                         ├── course/              │
                       site/ ────────────────────-┘
```

`course/` is the only thing both halves import, and it imports nothing. That shape is checked
on every run of `pnpm check:layers`.

## What the format says, in three places

Rung 3 splits `course/` into three packages. The split is by *kind of statement*, not by subject:

| | |
|---|---|
| `types/` | the vocabulary, and what `tutors.json` **looks like** — what other programs read |
| `model/` | what a course **is** in memory — the `Lo` tree and the markdown that fills it |
| `rules/` | what we will **tell an author** about theirs — V001 to V012 |

All three are claims about courses rather than about rendering, which is why they are one
concern and not three. See `docs/the-contract.md` and `docs/the-workspace.md`.
