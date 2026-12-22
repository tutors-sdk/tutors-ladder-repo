---
icon:
  type: mdi:source-branch-check
  color: 00979b
---

# Release engineering at scale

On rungs 1 to 7 a person writes the release pull request and a workflow makes the tag. On rung 8 a
program writes the pull request, and on rung 9 the release carries its evidence. Rung 10's release
idea is **automation with guard rails**: the same automation, made safe to leave switched on.

## Release candidates

A release candidate is a build you intend to ship, given a name before it ships. In the mono-repo
it is a tag, `vX.Y.Z-rc.N`, and four container images published as `X.Y.Z-rc.N`.
`pnpm release:candidate X.Y.Z` tags the candidate and starts the release harness, which compares the
candidate with what production runs. Every difference it observes must be covered by a claim in
`release/claims.yaml`. A difference nobody claimed stops the release.

The point of a candidate is that the final release is *the candidate*, not a rebuild of it. When the
final tag `vX.Y.Z` is pushed, `tools/scripts/promote-image.ts` retags the candidate's image only if
the two tags have the same git tree and the image's signature verifies. Same digest, no rebuild, so
what was judged is what ships.

## Release branches and the release pull request

A release branch freezes a release while work continues on `main`. `release/SOP.md` describes that
path: cut `release/X.Y.Z`, harden it, tag it. The mono-repo is moving to a different shape,
described in `docs/RELEASES.md`. release-please reads the Conventional Commit titles merged to
`main`, works out the next version, and keeps one release pull request open. Fixes go to `main` as
`fix:` pull requests and the release pull request picks them up, so there is one path for every
release, the hurried ones included. Merging it makes the tag and the GitHub release.

For that to be safe, the program needs readable input and a gate:

- `pr-title.yml` checks every pull request title is a Conventional Commit, and squash merging makes
  that title the commit release-please reads.
- The release pull request cannot merge until a required status, "Release gate", is green for its
  exact head commit. Only a candidate of that commit that passed the harness turns it green.

## Guard rails

Each guard answers one way a release could go wrong:

- **Off until someone decides.** release-please runs only when the repository variable
  `RELEASE_PLEASE` is `true`.
- **Who may release.** `release/SOP.md` names a Captain who owns go or no-go, and a Reviewer who
  authored no change in the release. The deploy announcement and the npm publish run in GitHub
  environments (`production`, `npm`), so maintainers can require a reviewer's approval for each.
- **Protected references.** Rulesets protect `main` and make the `release/X.Y.Z` snapshot branches
  read-only. The same idea applies to tags: a tag is created by the release, never by hand, and
  never moved.
- **Least permission.** `.github/workflows/release-please.yml` starts with `permissions: {}`, and each
  job asks only for what it needs, with a comment saying why. Its pull requests are pushed with a
  short-lived token from a GitHub App, so CI runs on them as on any other.
- **Pinned tools.** Every action is pinned by commit, and `zizmor.yml` checks the workflows for
  unsafe patterns.
- **Provenance.** Every published image is signed without a stored key, and carries a bill of
  materials and a build provenance attestation that anyone can verify with `cosign`.

In the ladder, rung 10's `docs/the-release.md` states which guards the rung itself relies on, and
`pnpm release:check` and `pnpm release:pack` remain the two scripts a release workflow runs, as they
are on every rung below.

## Read further

- Jez Humble and David Farley, *Continuous Delivery* (Addison-Wesley, 2010).
- *Semantic Versioning 2.0.0*, semver.org, and the *Conventional Commits 1.0.0* specification.
- *SLSA* (Supply-chain Levels for Software Artifacts), the OpenSSF specification, slsa.dev.
- Google, *Site Reliability Engineering* (O'Reilly, 2016), chapter "Release Engineering".
