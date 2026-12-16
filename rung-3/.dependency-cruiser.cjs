/**
 * Rung 3 enforces the final source-area boundaries while packages are introduced.
 *
 *   course/types → imports nothing
 *   course/model, course/rules → course/types
 *   course/generator → course/model and course/types
 *   apps/cli → course packages; the only composition root
 */
module.exports = {
  forbidden: [
    { name: "course-types-import-nothing", comment: "The serialized course contract is the lowest layer.", severity: "error", from: { path: "^src/course/types/" }, to: { pathNot: "^src/course/types/" } },
    { name: "course-imports-no-apps-or-ui", comment: "Course packages do not depend on apps or presentation.", severity: "error", from: { path: "^src/course/" }, to: { path: "^src/(apps|ui|services|platform)/" } },
    { name: "rules-knows-no-generator", comment: "Rules inspect source folders independently of generation.", severity: "error", from: { path: "^src/course/rules/" }, to: { path: "^src/course/generator/" } },
    { name: "only-cli-composes", comment: "The CLI is the composition root.", severity: "error", from: { pathNot: "^src/apps/cli/" }, to: { path: "^src/apps/cli/" } },
    { name: "tools-are-not-imported", comment: "Developer tools are run, never imported by the product.", severity: "error", from: { path: "^src/" }, to: { path: "^tools/" } },
    { name: "no-circular", comment: "Cycles invalidate the layer boundaries.", severity: "error", from: {}, to: { circular: true } },
    { name: "no-orphans", comment: "A module nothing imports is dead or miswired.", severity: "warn", from: { orphan: true, pathNot: "^(src/apps/cli/main|tools/)" }, to: {} }
  ],
  options: { doNotFollow: { path: "node_modules" }, tsPreCompilationDeps: true, exclude: { path: "(^|/)(tests|node_modules)/" }, enhancedResolveOptions: { extensions: [".ts", ".js"] }, reporterOptions: { text: { highlightFocused: true } } }
};
