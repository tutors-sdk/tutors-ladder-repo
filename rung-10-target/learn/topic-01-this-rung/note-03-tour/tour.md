---
icon:
  type: mdi:compass-outline
  color: 00979b
---

# A tour of rung 10

Rung 10 is large. This is one path through it, in an order that builds on what the lower rungs
taught. Paths are relative to `rung-10-target/`.

## 1. Run it

You need the Node.js version in `.nvmrc` and the pnpm version that `packageManager` in
`package.json` pins. Then:

```bash
pnpm install
cp .env.example .env
pnpm dev
```

and open `http://localhost:5173/course/reference-course`. The example environment turns on
anonymous mode, so no database or sign-in provider is needed; the reader fetches a published course
over the network. `README.md` explains what to do when that course cannot be reached. The other
apps start the same way, for example `pnpm --filter tutors-catalogue dev` or `pnpm dev:validator`.

## 2. See the shape

Read `README.md`, then `docs/ARCHITECTURE.md`. Together they explain the five areas, every package,
what each app composes and where each boundary is enforced. `AGENTS.md` is the same set of rules
in short form. Then read the five area READMEs, starting with `src/apps/README.md`.

## 3. Follow one page

`docs/COURSE-PAGE-WALKTHROUGH.md` follows one course page from the URL to the rendered cards,
naming every file on the way. If you have climbed the ladder you will recognise most of them.

## 4. Look at a running app from outside

Open these in `src/apps/reader/src/routes/`:

- `healthz/live/+server.ts`, the liveness probe: it answers 200 while the process can serve HTTP
  and checks nothing else.
- `healthz/+server.ts`, the readiness probe: it checks the environment, the database key and the
  database, and answers 503 when the app is misconfigured.

Then read `src/platform/logger/src/` and `src/platform/metrics/src/`, and the "Metrics" and "Logs"
sections of `operate/deploy/README.md`, which state the log and metrics contracts. `docs/slo.md`
explains the objectives in `release/slo.yaml`.

## 5. Follow a release

Read these in order:

1. `release/SOP.md`: the roles, the twelve steps and when to stop the line.
2. `docs/RELEASES.md`: how release-please writes the release pull request, and the release gate
   that must pass before it can merge.
3. `.github/workflows/release-please.yml`: look at the `permissions` lines. The workflow starts with
   none, and each job asks only for what it needs.
4. `tools/scripts/release-candidate.ts`, which tags a candidate and starts the release harness, and
   `tools/scripts/promote-image.ts`, which ships the candidate's image unchanged.
5. `operate/deploy/README.md`, sections "Published images" and "Verifying an image".

## 6. Follow a deploy, and going back

`operate/deploy/k8s/overlays/reader/kustomization.yaml` names the image production runs by tag and
digest. `tools/scripts/deploy-pin.ts` rewrites those pins and `release/deployed.json`.
`.github/workflows/deploy.yml` verifies them. Rolling back is the same command with the previous
version.

## Commands worth knowing

| Command | What it does |
| --- | --- |
| `pnpm check` | The rung's gate: builds, types, API reports, lint, dead code, tests with coverage floors, fuzzing |
| `pnpm check:types` | Type-checks the five apps (the mono-repo calls this one `check`) |
| `pnpm test` | Runs the suites under `tests/`, apart from the browser, release and fuzz suites |
| `pnpm test:runway` | The architecture, observability, conformance and other structural suites |
| `pnpm check:slo` | Fails when the alert rules differ from `release/slo.yaml` |
| `pnpm release:candidate X.Y.Z --dry-run` | Prints every command a candidate would run, and runs none |
| `pnpm deploy:pin X.Y.Z --dry-run` | Resolves and verifies the pins for a release, and changes nothing |

`CONTRIBUTING.md` lists every check CI runs on a pull request, and `docs/guides/SCRIPTS.md`
describes every root script.
