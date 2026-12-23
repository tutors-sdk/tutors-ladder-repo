# The (R)evolution of Tutors

A [Marp](https://marp.app) deck on how Tutors grew from one npm package in 2016 to the mono-repo, the
release harness, Studio and this ladder. At its centre are the architecture, how releases went from a written
checklist to continuous delivery, the modern tooling and the hardening. It ends by inviting people to climb rung 1.

| File | What it is |
|---|---|
| [`tutors-revolution.md`](./tutors-revolution.md) | The deck: 47 slides and an appendix, with speaker notes that say where each number comes from |
| [`tutors-revolution.pdf`](./tutors-revolution.pdf) | The same deck, ready to show |
| `img/` | Charts, screenshots and QR codes |
| `tools/` | The scripts that count the numbers and draw the charts |

## Present it

Open `tutors-revolution.md` in VS Code with the Marp extension, or use the command line from this folder:

```bash
npx @marp-team/marp-cli@4 --preview --allow-local-files tutors-revolution.md   # present, with speaker notes
npx @marp-team/marp-cli@4 --pdf --allow-local-files tutors-revolution.md       # write the PDF again
```

**Short of time?** These 22 slides tell the story on their own:
1, 2, 3, 4, 10, 12, 13, 18, 20, 21, 23, 24, 26, 27, 28, 31, 33, 36, 37, 43, 45, 46 and 47.

## Refresh the numbers

Everything was counted on 23 December 2026. To count again, clone the six Tutors repositories side by side
with their full history, sign in to the GitHub command line with `gh auth login`, then:

```bash
REPOS=/path/to/the/clones python3 tools/collect.py   # writes tools/data.json
python3 tools/charts.py                              # redraws the charts in img/
```

Add today's date to `TEST_DATES` in `collect.py` first if you want a new point on the test chart.

The charts follow `data.json`. The numbers written on the slides and in the notes do not, so update those by hand.
