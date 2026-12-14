/**
 * The architecture of rung 1, as rules rather than as a diagram.
 *
 * Three folders under src/, and the arrows between them point one way:
 *
 *     authoring ──┐
 *                 ├──→ format          (format imports nothing)
 *     reading   ──┘
 *
 *     tutors.ts ──→ authoring, reading  (the composition root, and the only place they meet)
 *
 * Note what is NOT here: a workspace, a package per folder, a build step. The real Tutors
 * monorepo enforces its layers exactly like this — by path, in dependency-cruiser — and not
 * by package boundaries. Thirty-nine package.json files is a packaging decision; this file
 * is the architecture.
 */
module.exports = {
  forbidden: [
    {
      name: "format-imports-nothing",
      comment: "The format is the contract both halves agree on. It depends on no part of the program.",
      severity: "error",
      from: { path: "^src/format/" },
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
      name: "no-circular",
      comment: "A cycle makes the layering meaningless; invert one of the dependencies instead.",
      severity: "error",
      from: {},
      to: { circular: true }
    },
    {
      name: "no-orphans",
      comment: "A module nothing imports is either dead or miswired.",
      severity: "warn",
      from: { orphan: true, pathNot: "^src/main\\.ts$" },
      to: {}
    }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    exclude: { path: "(^|/)tests/" },
    enhancedResolveOptions: { extensions: [".ts", ".js"] },
    reporterOptions: { text: { highlightFocused: true } }
  }
};
