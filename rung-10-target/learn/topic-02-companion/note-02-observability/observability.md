---
icon:
  type: mdi:chart-timeline-variant
  color: 00979b
---

# Observability

Tests tell you the code was right when it was checked. Observability tells you whether the system
is working now, for the people using it, and helps you find out why when it is not. It rests on a
few kinds of signal, each answering a different question.

## Logs: what happened

A log line records one event. Logs are most useful when a program, not a person, reads them, so the
Tutors apps write **structured logs**: in a container, every line is one JSON object. Every line
starts with the same keys in the same order (`timestamp`, `level`, `event`, `message`, `app` and a
few more), then the fields of its event, for example `request.completed` with its route, status and
`duration_ms`. `src/platform/logger/src/` defines this contract, and `operate/deploy/README.md` lists
it in full.

Two habits make logs searchable. The `message` is fixed text, so lines can be grouped by it, and
anything that varies goes in a field. And every request carries an id, taken from the
`x-request-id` header or generated, so all the lines from one request can be found together.

## Metrics: how much, how often, how fast

A metric is a number measured over time. Every app serves `GET /metrics` in the Prometheus format,
using `src/platform/metrics/src/`: a request counter, a latency histogram with fixed buckets, and a
count of requests in flight, each labelled by method, route and status. Labels never hold a value
per request, such as an id, because each distinct label value makes a new series to store.

`operate/observability/compose.yaml` starts Prometheus, which collects the numbers, and Grafana,
which draws them and raises alerts.

## Health: can it serve at all

Every app answers two probes. `/healthz/live` says the process can answer HTTP and checks nothing
else, so the platform restarts the container only when the process itself is stuck. `/healthz`
checks what the app needs, such as its configuration and its database. It answers 503 when the app
is misconfigured, so the platform sends it no traffic, and reports a database it cannot reach as
`degraded`. The Kubernetes base in `operate/deploy/k8s/base/deployment.yaml` uses the first for
liveness and the second for readiness. Keeping the two apart stops a database outage from turning
into a cycle of restarts.

## Service level objectives: how good is good enough

An **indicator** is a measured fraction, such as the share of reader responses that are not server
errors. An **objective** is the target for that fraction over a window. `release/slo.yaml` sets, for
example, 99.5% of reader responses not 5xx over 28 days. What remains, here 0.5%, is the **error
budget**: the failure the team has agreed to tolerate.

The budget changes what alerts mean. Instead of paging on a threshold, the alerts in
`operate/observability/grafana/provisioning/alerting/alerts.yml` fire on the *burn rate*, how fast
the budget is being spent, measured over a long and a short window together. A fast burn pages a
person; a slow one opens a ticket. The alerts are generated from the objectives (`pnpm slo:alerts`),
and `pnpm check:slo` fails if the two disagree. `docs/slo.md` explains the policy: with more than half
the budget spent only low-risk releases go out, and when it is all spent feature releases stop.

Objectives also connect operations to releases: the release harness judges each candidate against
the same file.

## Read further

- Betsy Beyer and others, *Site Reliability Engineering* (O'Reilly, 2016), chapters "Service Level
  Objectives" and "Monitoring Distributed Systems".
- *The Site Reliability Workbook* (O'Reilly, 2018), chapter "Alerting on SLOs".
- The Prometheus documentation, prometheus.io, on metric types and naming.
- The OpenTelemetry documentation, opentelemetry.io, for the signals in general.
