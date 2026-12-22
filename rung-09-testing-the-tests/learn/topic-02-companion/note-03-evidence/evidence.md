---
icon:
  type: mdi:certificate-outline
  color: "#1d4ed8"
---

# A release as a claim with evidence

A release says: this is version X, built from this commit, and it was checked. This note is about
making that sentence something a reader can verify rather than take on trust.

## The claim

Every rung of the ladder can be released. A release of a rung is a tag, a GitHub release on that
tag with the rung's changelog section and artefacts, and a green build of that commit. From rung 8,
release-please writes the release pull request from the Conventional Commits that touched the rung,
and merging it tags and releases. Rung 9 keeps that and adds evidence. `docs/the-release.md` states
the rung's contract and its release steps; `pnpm release:check` runs the checks a release needs, and
`pnpm release:pack` builds the artefacts.

Rung 9's release idea follows from its theme. The rung has spent its effort making the checks
trustworthy, so a release should carry what the checks measured, and should not be cut unless the
slower checks pass. In the ladder's release design that means:

- `pnpm check:deep`, with its property tests, mutation floors and bundle budget, gates the release
  pull request, though not ordinary pull requests, where it would be too slow;
- the ratchets compare with the last release as well as the last commit;
- the evidence (coverage, mutation scores and bundle sizes), a software bill of materials and a
  build provenance attestation are attached to the release.

## Supply-chain evidence

The numbers say how well the code was tested. Two other documents say what the artefact is and where
it came from.

**A software bill of materials (SBOM)** lists the components inside an artefact: each package, its
version, its licence, and how it was identified. Its main use comes later. When a vulnerability is
announced in some library, the owner of a hundred released artefacts can answer "which of ours
contain it?" by searching their SBOMs rather than rebuilding each one. Two formats are widely used:
SPDX, an ISO standard, and CycloneDX, an Ecma standard. An SBOM is generated from the lockfile or the
built artefact, not written by hand.

**Build provenance** is a signed statement of how an artefact was made: which source, at which
commit, by which build process, with which inputs. A reader who downloads an artefact can check that
the signature is valid and that the statement names the repository and workflow they expect. That
rules out an artefact built on someone's laptop, or from a commit that never passed review, being
passed off as the release. The SLSA framework describes levels of assurance for provenance, and the
in-toto attestation format is the common way to write it down. On GitHub, an artefact attested by a
workflow can be checked with `gh attestation verify`.

## Why this belongs with testing

Testing, an SBOM and provenance answer three parts of one question a user of a release might ask:
was it checked, what is in it, and is it the thing that was checked? Each without the others leaves
a gap. A well-tested commit says nothing about an artefact built somewhere else. A signed artefact
says nothing about whether its tests notice faults. Rung 9's checks make the first answer worth
giving; the evidence attached to a release makes all three something a reader can verify.

## What a reader can do with it

- Compare the mutation scores and bundle sizes of two releases, and see what a release changed in
  quality as well as in code.
- Search the SBOMs when a vulnerability is announced.
- Verify that an artefact was built by the release workflow from the tagged commit before trusting it.

Rung 10 adds the guard rails around the same process: a second person to approve, protected tags,
and a switch that turns releasing off.

## Read further

- The SLSA specification (Supply-chain Levels for Software Artifacts), published by the OpenSSF.
- NTIA, *The Minimum Elements For a Software Bill of Materials (SBOM)*, 2021.
- ISO/IEC 5962:2021 (SPDX) and ECMA-424 (CycloneDX), the two common SBOM formats.
- GitHub's documentation on artifact attestations and `gh attestation verify`.
