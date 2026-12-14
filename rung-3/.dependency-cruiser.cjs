/**
 * The architecture of rung 3, as rules rather than as a diagram.
 *
 *     @tutors/types     src/format/types      imports nothing
 *       ↑        ↑
 *   @tutors/model   @tutors/rules             rules no longer touches the model at all
 *       ↑    ↑
 *   gen    static
 *       ↑    ↑
 *       cli                                   the composition root
 *
 * **The question this rung has to answer: now that every folder is a package, is this file
 * redundant?** pnpm already refuses an import of a package that is not in `dependencies`, and
 * Node already refuses an import that reaches past an entry point.
 *
 * It is not redundant, for two reasons.
 *
 * 1. **A manifest says what may be imported, not what should be.** `@tutors/gen` is entitled
 *    to depend on `@tutors/static` the moment somebody adds a line to its package.json — and
 *    that line is easy to add and easy to wave through in review. The rule below says the
 *    direction is wrong *whatever the manifest says*, which is a different and stronger
 *    claim.
 *
 * 2. **Paths outlive packages.** The real Tutors monorepo has thirty-nine packages and still
 *    enforces its seven layers by path glob, because the layers are not one-to-one with the
 *    packages and never will be. Packaging and architecture are different decisions; mixing
 *    them means you can only ever have as many architectural rules as you have package.json
 *    files.
 *
 * So the gates overlap on purpose. `tests/architecture/packages.test.ts` checks the manifests
 * describe reality; this file checks reality is the shape we meant.
 */
module.exports = {
  forbidden: [
    {
      name: "format-imports-only-format",
      comment: "The format is the contract every other part agrees on. It depends on no part of the program.",
      severity: "error",
      from: { path: "^src/format/" },
      to: { path: "^src/(authoring|reading|cli)/" }
    },
    {
      name: "types-imports-nothing",
      comment:
        "The vocabulary and the published contract sit at the bottom of the graph. Anything that reads the shape of tutors.json installs this and nothing else — which is the whole reason it was split out of the model.",
      severity: "error",
      from: { path: "^src/format/types/" },
      to: { pathNot: "^src/format/types/" }
    },
    {
      name: "rules-knows-no-generator",
      comment:
        "The validator reads the course folder itself. It must be able to report on folders the generator discards, which it could not do through parseCourse — and keeping the two apart is what stops the rules quietly becoming a second generator.",
      severity: "error",
      from: { path: "^src/format/rules/" },
      to: { path: "^src/(authoring|reading)/" }
    },
    {
      name: "authoring-knows-no-html",
      comment: "Authoring turns a folder into a Course. Rendering is someone else's job.",
      severity: "error",
      from: { path: "^src/authoring/" },
      to: { path: "^src/reading/" }
    },
    {
      name: "reading-knows-no-folders",
      comment: "Reading turns a Course into a website. It never touches the author's folder layout.",
      severity: "error",
      from: { path: "^src/reading/" },
      to: { path: "^src/authoring/" }
    },
    {
      name: "only-the-cli-composes",
      comment: "src/cli is the one place that knows about both halves. Nothing else may import it.",
      severity: "error",
      from: { pathNot: "^src/cli/" },
      to: { path: "^src/cli/" }
    },
    {
      name: "tools-are-not-imported",
      comment: "tools/ is run by a developer, never imported by the program. An import the other way is fine.",
      severity: "error",
      from: { path: "^src/" },
      to: { path: "^tools/" }
    },
    {
      name: "no-circular",
      comment: "A cycle makes the layering meaningless; invert one of the dependencies instead.",
      severity: "error",
      from: {},
      to: { circular: true }
    },
    {
      name: "no-orphans",
      comment: "A module nothing imports is either dead or miswired. knip says the same about files; this says it about the graph.",
      severity: "warn",
      from: { orphan: true, pathNot: "^(src/cli/main|tools/)" },
      to: {}
    }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    exclude: { path: "(^|/)(tests|node_modules)/" },
    enhancedResolveOptions: { extensions: [".ts", ".js"] },
    reporterOptions: { text: { highlightFocused: true } }
  }
};
