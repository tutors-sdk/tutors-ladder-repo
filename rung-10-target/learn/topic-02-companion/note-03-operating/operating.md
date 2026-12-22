---
icon:
  type: mdi:server-network
  color: 00979b
---

# Operating what you ship

A release is a record: a version, a tag, some artefacts. Operating is what happens after: putting
that release in front of people, knowing exactly what is running, and being able to go back.

## Deployment: one artefact, many places

The Tutors apps run as container images. One `Dockerfile` at the root builds any app, chosen with
`--build-arg APP_NAME=<app>`, and `.github/workflows/image-build.yml` publishes them to
`quay.io/tutors-sdk/tutors-<app>`. The same image runs on a laptop with `compose.yaml`, in a
staging stack, and in production on Kubernetes. Configuration that differs between those places
comes from the environment, not from the image, so an image can be checked once and run anywhere.

The Kubernetes manifests are in `operate/deploy/k8s/`: a shared `base/` (the deployment, service,
probes and a disruption budget) and one overlay per app under `overlays/`, which adds only what
differs. Kustomize combines them.

## Pinning what runs by digest

A container tag such as `18.1.0` or `latest` is a name that can be moved. A **digest**
(`sha256:…`) is the hash of the image's content, and cannot point at anything else. Each overlay,
for example `operate/deploy/k8s/overlays/reader/kustomization.yaml`, names its image by both: the tag
for people to read, the digest for the platform to pull.

`pnpm deploy:pin X.Y.Z` moves those pins for a release. For each app it asks the registry which
digest the tag names, checks that the digest was signed by the image-build workflow, and writes the
tag and digest side by side. It also writes `release/deployed.json`, the record of what production
runs: the release, its commit, when it was pinned, and the four digests. The pins arrive as a pull
request, and `.github/workflows/deploy.yml` verifies them again before and after the merge. So a
deploy is a reviewed change to files in the repository, and the answer to "what is running?" is a
file anyone can read.

## Rollback

Things go wrong after release that no check caught. The question is how quickly you can return to
the last good state, and whether that path has been used before you need it.

Because production is a set of digest pins, going back is the same operation as going forward:
`pnpm deploy:pin` with the previous version, through the same pull request and the same checks.
`release/SOP.md` makes this a rule: after a deploy there is a 24-hour watch window, and a problem
in that window means roll back first and investigate after. `docs/slo.md` says the same for alerts:
a burn that started with a deploy is rolled back before it is diagnosed.

Rolling back code is only safe if the data still fits the older code. Database migrations, in
`operate/supabase/migrations/`, follow an expand and contract pattern: a release may add to the
schema, but removing something the previous release still reads waits for a later release.
`pnpm check:migrations` reads the SQL of new migrations and refuses a destructive step that
ships too early, and the release harness rehearses the migration against the deployed version's
schema.

## Learning from it

A stop or a rollback in Tutors is followed by a short written analysis that ends in one concrete
change: a new test, a new check, a change to the standard work. `release/SOP.md` lists the kinds of
change allowed. "Human error" is never accepted as the cause; it is the prompt for the next
question. The aim is a system that makes the same mistake harder to repeat.

## Read further

- Michael T. Nygard, *Release It!*, second edition (Pragmatic Bookshelf, 2018).
- Betsy Beyer and others, *Site Reliability Engineering* (O'Reilly, 2016), chapter "Postmortem
  Culture: Learning from Failure".
- The Kubernetes documentation, kubernetes.io, on Deployments, probes and Kustomize.
- The Open Container Initiative's *Image Format Specification*, on digests and content addressing.
