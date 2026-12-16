/** Rung 4 keeps the course model independent and browser imports free of Node builtins. */
module.exports = {
  forbidden: [
    { name: "course-types-import-nothing", comment: "The serialized course contract is the lowest layer.", severity: "error", from: { path: "^src/course/types/" }, to: { pathNot: "^src/course/types/" } },
    { name: "course-does-not-import-apps-or-ui", comment: "Course packages do not depend on apps, services or presentation.", severity: "error", from: { path: "^src/course/" }, to: { path: "^src/(apps|services|ui)/" } },
    { name: "rules-knows-no-generator", comment: "Validation inspects source folders independently of generation.", severity: "error", from: { path: "^src/course/rules/" }, to: { path: "^src/course/generator/" } },
    { name: "site-knows-no-authoring", comment: "Static rendering consumes Course objects and never reads author files.", severity: "error", from: { path: "^src/course/generator/site/" }, to: { path: "^src/course/generator/authoring/" } },
    { name: "only-apps-compose", comment: "Apps are composition roots; lower-level packages may not import them.", severity: "error", from: { pathNot: "^src/apps/" }, to: { path: "^src/apps/" } },
    { name: "browser-packages-do-not-import-generator", comment: "Browser code cannot import the Node file-system generator.", severity: "error", from: { path: "^src/(apps/reader|services/course|ui/(components|navigation|primitives))/" }, to: { path: "^src/course/generator/" } },
    { name: "browser-packages-use-no-node-builtin", comment: "Browser packages cannot import Node builtins.", severity: "error", from: { path: "^src/(apps/reader|services/course|ui/(components|navigation|primitives))/" }, to: { dependencyTypes: ["core"] } },
    { name: "tools-are-not-imported", comment: "Developer tools are run, never imported by product code.", severity: "error", from: { path: "^src/" }, to: { path: "^tools/" } },
    { name: "no-circular", comment: "Cycles invalidate the layer boundaries.", severity: "error", from: {}, to: { circular: true } },
    { name: "no-orphans", comment: "Unreachable modules are dead or miswired.", severity: "warn", from: { orphan: true, pathNot: "^(src/apps/(cli/main|reader/(src/routes/|src/lib/index\\.ts|vite\\.config))|tools/)" }, to: {} }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    exclude: { path: "(^|/)(tests|node_modules)/|^src/apps/reader/(\\.svelte-kit|build|static)/" },
    enhancedResolveOptions: { extensions: [".ts", ".js", ".svelte"] },
    reporterOptions: { text: { highlightFocused: true } }
  }
};
