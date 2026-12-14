# The format at rung 1

A Tutors course is a folder. The kind of each learning object is the first part of its folder's
name — there is no registry, no manifest, and nothing in frontmatter that declares it.

## The sixteen kinds this rung renders

A kind is in rung 1 if rendering it needs nothing but files.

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
See `getLoType` in `src/authoring/gen/resource-builder.ts`.

## The three kinds this rung does not render

| Kind | What it needs that rung 1 has not got |
|---|---|
| `quiz` | someone to mark it — and, later, everyone taking it at once |
| `notebook` | a kernel, and a browser that can run one |
| `whiteboard` | somewhere to keep the drawing between visits |

They are still in the vocabulary. `src/format/model/types/type-utils.ts` lists all nineteen
kinds, and `styles.ts` still carries an icon and a colour for each. This rung is a true subset
of the real model, not a fork of it — so when a later rung adds the machinery, nothing in the
format has to change.

Write a `quiz-…` folder into a course on this rung and the generator will type it correctly and
then have no template to render it with. That is the honest answer, and it is the point.

## Where the pipeline splits

```
your folder          a Course                 a website
     │                   │                        │
     └── authoring/ ─────┤                        │
                         ├── format/              │
                    reading/ ────────────────────-┘
```

`format/` is the only thing both halves import, and it imports nothing. That shape is checked
on every run of `pnpm check:layers`.
