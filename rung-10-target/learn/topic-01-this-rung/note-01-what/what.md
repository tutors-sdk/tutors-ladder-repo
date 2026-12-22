---
icon:
  type: mdi:view-dashboard-outline
  color: 00979b
---

# What rung 10 is

Rung 10 is the Tutors mono-repo itself, in the layout every lower rung has been growing towards.
Each rung below it lifted code from here and trimmed away what a later rung would bring. This rung
trims nothing. What you read here is what the project runs.

## The source, by responsibility

Product code lives in five areas under `src/`, and each area may import only from itself or from
an area to its left:

```
course ← platform ← services ← ui ← apps
```

- `src/course/` is what a course is: types, model, rules, the generators and the authoring tools.
- `src/platform/` is what every app needs: configuration, identity contracts, logging, metrics,
  languages, roles, privacy.
- `src/services/` is behaviour and integration: loading courses, the data API, Realtime, sign-in,
  and learning analytics.
- `src/ui/` holds the Svelte components, navigation, themes, accessibility and guided tours.
- `src/apps/` is what people run.

Each area has a `README.md` listing its packages. `pnpm test:runway` fails on an import that breaks
the rule.

## What this rung adds

Rung 9 had two applications, the reader and Tutors Live, and a `tutors` program with `website`,
`build` and `validate`. Rung 10 completes both.

**Five apps** in `src/apps/`:

| App | What it is |
| --- | --- |
| `reader` | The course reader behind tutors.dev |
| `catalogue` | The course catalogue |
| `live` | Live classroom and presence |
| `time` | Student activity and time-tracking dashboard |
| `validator` | Validation of a published course or an uploaded ZIP |

**The full CLI.** `src/apps/cli/src/commands.ts` lists the commands of the one `tutors` program:
`build`, `website`, `validate`, `import`, `rewire`, `create` and `--version`. It is published to npm
as `tutors` from `src/apps/cli/npm/tutors/`, on its own version line.

**Two packages the plan held back.** `src/services/time/` serves Tutors Time, and
`src/platform/metrics/` gives every app a Prometheus endpoint. Both arrive here because the apps and
the deployment that use them arrive here.

**Operations**, under `operate/`:

- `operate/deploy/` holds the Kubernetes manifests: a shared base and one overlay per app.
- `operate/observability/` runs Prometheus and Grafana, with a dashboard and alert rules.
- `operate/supabase/migrations/` holds the database migrations.

**Release engineering**, spread across a few places:

- `release/` holds the release records: `claims.yaml`, `slo.yaml` and `deployed.json`.
- `release/SOP.md` is the standard work for a release: roles, twelve steps, and when to stop.
- `.github/workflows/` holds the image build, the release-please workflow, the release gate, the
  deploy workflow and the scheduled checks.
- `tools/scripts/` holds the programs those workflows run, such as `release-candidate.ts`,
  `promote-image.ts` and `deploy-pin.ts`.

**Observability in the apps.** Every app writes one JSON object per log line, serves `/metrics`,
and answers two health probes, `/healthz` and `/healthz/live`.

## One version for the product

The reader, catalogue, live and time images, the static reader and the GitHub release all share one
product version, `vX.Y.Z`. The `tutors` npm package is the exception, because courses pin it by
major version (`npx tutors@5`). The ladder gives the rung as a whole its own version, starting at
`1.0.0`, in `version.txt`; the product versions inside it stay as they are.
