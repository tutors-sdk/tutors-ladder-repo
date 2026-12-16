# Rung 9 design: assurance about the assurance

**Status:** approved 2026-12-16. Shared rules: [README.md](./README.md).

**Question answered:** how do we know the tests would notice? **No product change:** `src/` is
identical to rung 8, and a test proves it.

```text
rung-9/
├─ tests/    + fuzz · mutation · generator · conformance · performance · suite-health · a11y
├─ tools/scripts/checks/                       the scripts that judge the suite
└─ reports/                                    floors, budgets and known findings
```

| Check | Question it asks |
|---|---|
| Mutation floors | If the code were wrong, would a test fail? |
| Fuzzing | What about inputs nobody thought of? |
| EARS audit | Is each requirement well formed and proven? |
| Suite health | Are tests skipped, focused or empty? |
| Coverage floors | Has tested code become untested? |
| Generator corpus | Did the output change for a real course? |
| Bundle budget | Did the page get heavier? |

Each ships with a **worked failure**: a small patch in the docs that breaks the code or weakens a
test, and the check that catches it. Floors only go up. `pnpm check` stays quick; mutation and
fuzzing run under `pnpm check:deep`.

Lighthouse, load testing, container and release checks stay at rung 10, which has something to
deploy.
