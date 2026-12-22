---
icon:
  type: mdi:puzzle-outline
  color: "#00979b"
---

# Modularity, workspaces and monorepos

A module is a decision hidden behind an interface. A workspace is a way to keep many modules in
one repository and still make each one say what it needs.

## Modules hide decisions

The classic statement is David Parnas's, from 1972: divide a system so that each module hides a
design decision that is likely to change, and exposes only what others need to use it. The
benefit is not tidiness. It is that a change to the hidden decision stays inside one module.

Two words describe how well that works. **Cohesion** is how closely the contents of a module
belong together; **coupling** is how much one module depends on the details of another. A good
split has high cohesion inside each module and low, explicit coupling between them. Rung 3's
`@tutors/types` is a small example: it holds the vocabulary of a course and the shape of
`tutors.json`, and nothing else, so anything that needs only the contract can depend on only the
contract.

A second rule follows from the first. **Dependencies should point one way, without cycles**, and
towards the parts that change least. Robert C. Martin calls these the Acyclic Dependencies and
Stable Dependencies principles. In rung 3 every arrow points down towards `@tutors/types`, and the
dependency-cruiser rule `no-circular` refuses any cycle.

## Folders are not modules

Most languages let any file import any other. A folder named `model` is a module only by
agreement, and the agreement erodes one convenient import at a time. A **package** is a stronger
unit: it has a name, a manifest listing what it depends on, and (in Node) an `exports` field
saying what it offers. The tooling can then check the agreement instead of relying on it.

## Workspaces

A **workspace** is a set of packages developed together in one repository, installed by one
command, with dependencies between them resolved to the local folders rather than to a registry.
npm, Yarn and pnpm all support workspaces. pnpm reads the list of package folders from
`pnpm-workspace.yaml`, and a dependency written `workspace:*` always means "the copy in this
repository". pnpm also installs strictly: a package can only resolve what is linked for it, which
is usually what it declared. Rung 3 shows the limit of that: its root `package.json` declares all
five packages for its tests and tools, so the root `node_modules` holds a link to each, and an
undeclared import from inside `src/` still resolves. A test closes the gap.

## Monorepos

A **monorepo** keeps many projects in one version-control repository. The Tutors mono-repo holds
the reader, the CLI and their packages together; the ladder itself holds ten rungs in one
repository. The usual case for a monorepo is that a change across several packages can land as
one commit, reviewed and tested together, and that there is one set of tools and one dependency
tree. The usual costs are tooling that must scale with the repository, and boundaries that must be
enforced on purpose because nothing physical separates the projects.

That second cost is the point of this rung. In a monorepo every package is one relative import
away from every other. Packages, manifests and checks are how the boundaries stay real.

## Read further

- D. L. Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules",
  *Communications of the ACM*, 15(12), 1972.
- John Ousterhout, *A Philosophy of Software Design* (Yaknyam Press): deep modules and
  information hiding.
- Robert C. Martin, *Clean Architecture* (Prentice Hall, 2017): the component principles,
  including acyclic and stable dependencies.
- The pnpm documentation on workspaces (pnpm.io).
