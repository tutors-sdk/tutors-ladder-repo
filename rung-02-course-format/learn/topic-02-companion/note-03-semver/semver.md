---
icon:
  type: mdi:tag-outline
  color: f59e0b
---

# Semantic versioning as a promise

A version number is a message to the people who depend on you: it says whether the next release can break them.

## The rules in brief

**Semantic versioning** writes a version as `MAJOR.MINOR.PATCH`. Given a public interface:

- a change that can break a consumer increases **major**;
- a new capability that breaks nobody increases **minor**;
- a fix that changes no promise increases **patch**.

The specification at semver.org is short and worth reading whole. Its first requirement is the one most often skipped: the software must *declare a public API*. Without a statement of what is promised, there is no way to say whether a change breaks it, and the number means nothing.

## The number is a promise, not a description

A consumer who writes `^1.4.0` in their `package.json` is trusting that every `1.x` release after it will work for them. The version is how a producer keeps or breaks that trust at scale, without talking to each consumer. Read that way, choosing a version is not bookkeeping at the end of a release. It is a claim about compatibility, and a claim can be checked.

Two things make the claim hard in practice. People underestimate what they have promised: with enough users, every observable behaviour of a system, documented or not, ends up depended on by someone (an observation often called *Hyrum's Law*). And a person deciding the bump by memory will sometimes forget a change.

## What rung 2 promises

Every rung of the ladder states its contract in `docs/the-release.md`, and the contract grows as the rung does. Rung 1 promises its commands and the layout of the site `tutors website` writes. Rung 2 adds two things:

- **`tutors.json`**, as its schema and golden file describe it. Removing a field, or changing its type, is a major change.
- **The rule codes.** `V002` must mean the same thing for ever, and severity is part of the rule. A course that passed `tutors validate` in one release and fails in the next has been broken, so a rule that becomes stricter, or a new rule at error severity, is a major change too.

A new optional field, or a new rule at warning severity, is minor. A better message for an existing rule is a patch. Documentation and tests alone are a patch.

## Rung 2's release idea: the contract decides the bump

Because rung 2 now has its contract as files, the bump does not have to be decided by memory. The release design gives rung 2 this idea: `pnpm release:check` compares the current schema and golden `tutors.json` with those of the last release, and refuses a version bump smaller than the difference: a removed field with only a minor bump does not pass. The schema itself becomes a release artefact, so a consumer can fetch the contract for the exact version they use, alongside what `pnpm release:pack` produces.

`pnpm check` must work without a network, so the previous release's contract is kept in a small `reports/released/` folder that each release commits back. The check reads that folder, not the internet.

The comparison can only find what the files capture. It can tell that a field disappeared; it cannot tell that a field now means something different. The version stays a human promise. The check makes it harder to break it by accident.

## Read further

- Tom Preston-Werner, *Semantic Versioning 2.0.0*, at semver.org.
- Titus Winters, Tom Manshreck and Hyrum Wright, *Software Engineering at Google* (O'Reilly, 2020): chapter 1 introduces Hyrum's Law, and chapter 21, "Dependency Management", discusses the limits of semantic versioning.
- *Keep a Changelog*, at keepachangelog.com.
