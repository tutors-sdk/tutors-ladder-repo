/**
 * The architecture of this rung, expressed as dependency rules.
 *
 *   course/model → imports nothing
 *   course/types → imports nothing but the list of kinds in course/model/types/type-utils.ts
 *   course/generator → course/model
 *   apps/cli → course packages; the composition root
 *   tools/ → may run the CLI, as a person at a terminal would
 *
 * The one import from course/types into the model is allowed by name, not by pattern. It looks
 * harmless while these are folders; rung 3 makes them packages and finds out what it costs.
 */
module.exports = {
  forbidden: [
    { name: "course-model-imports-nothing", comment: "The course model is the base of the product graph.", severity: "error", from: { path: "^src/course/model/" }, to: { path: "^src/(apps|course/generator)/" } },
    { name: "course-rules-knows-no-generator", comment: "Rules inspect source folders independently of generation.", severity: "error", from: { path: "^src/course/rules/" }, to: { path: "^src/course/generator/" } },
    { name: "course-types-import-nothing", comment: "The serialized course contract is the lowest layer.", severity: "error", from: { path: "^src/course/types/" }, to: { pathNot: "^src/course/(types/|model/types/type-utils\\.ts$)" } },
    { name: "generator-site-knows-no-authoring", comment: "Static rendering consumes a Course and never reads the author's files.", severity: "error", from: { path: "^src/course/generator/site/" }, to: { path: "^src/course/generator/authoring/" } },
    { name: "only-cli-composes", comment: "The CLI is the composition root. Tools may run it; nothing in the product may import it.", severity: "error", from: { pathNot: "^(src/apps/cli|tools)/" }, to: { path: "^src/apps/cli/" } },
    { name: "no-circular", comment: "Cycles invalidate the layer boundaries.", severity: "error", from: {}, to: { circular: true } },
    { name: "no-orphans", comment: "A module nothing imports is dead or miswired.", severity: "warn", from: { orphan: true, pathNot: "^src/apps/cli/main\\.ts$" }, to: {} }
  ],
  options: { doNotFollow: { path: "node_modules" }, tsPreCompilationDeps: true, exclude: { path: "(^|/)tests/" }, enhancedResolveOptions: { extensions: [".ts", ".js"] }, reporterOptions: { text: { highlightFocused: true } } }
};
