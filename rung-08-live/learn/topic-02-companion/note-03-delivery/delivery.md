---
icon:
  type: mdi:rocket-launch
  color: "#7c3aed"
---

# Continuous integration, automation and continuous delivery

Three ideas that are often run together. They build on each other, but they are not the same.

## Continuous integration

**Continuous integration** is a practice before it is a tool: everyone merges their work into the
main line often, at least daily, and every merge is checked by an automated build and test run. The
point is that problems are small when they are found. Two people who integrate once a month find a
month of conflicts; two who integrate daily find a day's.

A CI server makes the practice enforceable. In this repository `.github/workflows/check.yml` runs
each rung's `pnpm check` on every pull request and on every push to `main`. A red build is
everyone's problem, and fixing it comes before new work.

## Automation, and the shape of a pipeline

Automation means a machine does the steps a person would otherwise do from memory, the same way
every time. A **pipeline** strings those steps into stages, each a gate the change must pass
before the next, slower or riskier one starts:

1. **Commit stage.** Install from the lockfile, type-check, lint, run the fast tests. Minutes.
2. **Acceptance stage.** Slower tests against a built artefact: browser tests, integration with a
   database.
3. **Release stage.** Build the artefact once, record what it is (a version, a checksum, a list of
   its files), and make it available.
4. **Deployment.** Put that same artefact into an environment.

Two principles carry most of the weight: **build once**, so that what is released is exactly what
was tested, and **fail fast**, so that the cheap checks run first. A pipeline also needs to be
safe to run: least permission for each job, actions pinned to a known version, and no secrets
where untrusted code can reach them.

## Continuous delivery

**Continuous delivery** means every change that passes the pipeline *could* be released, and
releasing is a routine decision rather than a project. **Continuous deployment** goes one step
further and releases every such change automatically. The ladder practises the first: nothing is
deployed anywhere, but every rung can be released.

## What a release pull request automates

A release is a version, a record of what changed, and proof that it was built and checked. By hand
that means choosing the next version, writing the changelog, bumping `package.json`, tagging and
writing the release notes. Each is easy to get slightly wrong.

A release pull request automates the writing. A tool reads the commit messages since the last
release, written as **Conventional Commits** (`feat:` for a new capability, `fix:` for a fix,
`feat!:` or a `BREAKING CHANGE` footer for an incompatible change), and works out the next
**semantic version** from them: major, minor or patch. It opens a pull request that bumps the
version and adds the changelog section. People review that pull request like any other. Merging it
creates the tag and the release. The decision stays with a person; the clerical work does not.

## Rung 8's release idea

Rungs 1 to 7 are released by hand, through one workflow. Rung 8's idea is **two applications, one
release, written by a program**. The reader and Tutors Live are built from one tag and listed in one
manifest, and a contract test holds the Realtime message shapes. From this rung the release
contract includes those shapes: a message the previous reader or Live cannot read is a major
change. release-please arrives here in its simplest form:
one configuration file, one manifest, the default workflow token. It opens the release pull request,
and merging it tags and releases; a second job runs `pnpm release:check` and `pnpm release:pack`
on the tag and attaches what they produce. The rung's contract and how to release it are in
`docs/the-release.md`. Rungs 9 and 10 add evidence and guard rails to the same pipeline.

## Read further

- Jez Humble and David Farley, *Continuous Delivery* (Addison-Wesley, 2010): the deployment
  pipeline.
- Nicole Forsgren, Jez Humble and Gene Kim, *Accelerate* (IT Revolution, 2018): the evidence that
  these practices pay.
- The Conventional Commits specification, version 1.0.0, and Semantic Versioning 2.0.0
  (semver.org).
- The release-please project, `googleapis/release-please` on GitHub.
