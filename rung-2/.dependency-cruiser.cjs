/**
 * The architecture of rung 2, as rules rather than as a diagram.
 *
 *     authoring ──┐
 *                 ├──→ format/{model, schema, rules}
 *     reading   ──┘
 *
 *     tutors.ts ──→ authoring, reading, format
 *
 * **One rule changed its name since rung 1, and that is the point.** Rung 1 said
 * `format-imports-nothing`, because `format/` was a single folder that imported nothing at
 * all. Rung 2 gives it three, and `schema/` and `rules/` both need the kind list out of
 * `model/`. So the rule is now `format-imports-only-format`: the contract may be built out of
 * its own parts, and still depends on no part of the program.
 *
 * Weakening a gate deliberately, in a commit, with the reason written down, is a normal and
 * healthy thing. Weakening one quietly because it went red is how a codebase stops having an
 * architecture.
 *
 * The new rule worth reading is `rules-knows-no-generator`. See `format/rules/tree.ts`.
 */
module.exports = {
  forbidden: [
    {
      name: "format-imports-only-format",
      comment: "The format is the contract every other part agrees on. It depends on no part of the program.",
      severity: "error",
      from: { path: "^src/format/" },
      to: { path: "^src/(authoring|reading)/" }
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
      name: "schema-is-plain-data",
      comment:
        "The published contract carries nothing behind it. tutors-json.ts may read the kind list out of the model and nothing else, so anyone can copy the file out and still have a schema.",
      severity: "error",
      from: { path: "^src/format/schema/" },
      to: { pathNot: "^src/format/(schema|model/types)/" }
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
      comment: "A module nothing imports is either dead or miswired.",
      severity: "warn",
      from: { orphan: true, pathNot: "^(src/main|tools/)" },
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
