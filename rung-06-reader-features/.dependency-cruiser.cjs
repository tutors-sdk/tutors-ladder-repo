/**
 * The course model stays independent, browser code stays free of Node builtins, and from rung 5
 * the reader's layers point one way: apps compose services and UI; UI goes components →
 * navigation → primitives → themes and accessibility; services and platform never import UI.
 * Rung 6 adds the bottom of the UI: `ui/themes` and `ui/accessibility` import no other UI.
 *
 * Resolution follows each workspace package's `exports`. Without `exportsFields` and
 * `conditionNames` a subpath import such as `@tutors/ui-primitives/utils/sanitize` is left
 * unresolved, and a rule about where it points can never fire.
 */
module.exports = {
  forbidden: [
    { name: "course-types-import-nothing", comment: "The serialized course contract is the lowest layer.", severity: "error", from: { path: "^src/course/types/" }, to: { pathNot: "^src/course/types/" } },
    { name: "course-does-not-import-apps-or-ui", comment: "Course packages do not depend on apps, services or presentation.", severity: "error", from: { path: "^src/course/" }, to: { path: "^src/(apps|services|ui)/" } },
    { name: "rules-knows-no-generator", comment: "Validation inspects source folders independently of generation.", severity: "error", from: { path: "^src/course/rules/" }, to: { path: "^src/course/generator/" } },
    { name: "site-knows-no-authoring", comment: "Static rendering consumes Course objects and never reads author files.", severity: "error", from: { path: "^src/course/generator/site/" }, to: { path: "^src/course/generator/authoring/" } },
    { name: "platform-imports-no-services-ui-or-apps", comment: "Shared page state is the bottom of the browser stack.", severity: "error", from: { path: "^src/platform/" }, to: { path: "^src/(services|ui|apps)/" } },
    { name: "services-import-no-ui", comment: "Services load and convert courses; drawing them is the UI's job.", severity: "error", from: { path: "^src/services/" }, to: { path: "^src/(ui|apps)/" } },
    { name: "primitives-import-no-navigation-or-components", comment: "Primitives are the UI's lowest layer.", severity: "error", from: { path: "^src/ui/primitives/" }, to: { path: "^src/ui/(navigation|components)/" } },
    { name: "themes-and-accessibility-import-no-other-ui", comment: "Themes and accessibility are the floor of the UI: every UI layer may use them, so they may use none.", severity: "error", from: { path: "^src/ui/(themes|accessibility)/" }, to: { path: "^src/ui/(primitives|navigation|components|themes|accessibility)/", pathNot: "^src/ui/$1/" } },
    { name: "navigation-imports-no-components", comment: "UI layers go components → navigation → primitives.", severity: "error", from: { path: "^src/ui/navigation/" }, to: { path: "^src/ui/components/" } },
    { name: "only-apps-compose", comment: "Apps are composition roots; lower-level packages may not import them. Tools are run like apps, and drive the CLI.", severity: "error", from: { pathNot: "^(src/apps/|tools/)" }, to: { path: "^src/apps/" } },
    { name: "browser-packages-do-not-import-generator", comment: "Browser code cannot import the Node file-system generator.", severity: "error", from: { path: "^src/(apps/reader|platform/(runes|i18n)|services/course|ui/(components|navigation|primitives|themes|accessibility))/" }, to: { path: "^src/course/generator/" } },
    { name: "browser-packages-use-no-node-builtin", comment: "Browser packages cannot import Node builtins.", severity: "error", from: { path: "^src/(apps/reader|platform/(runes|i18n)|services/course|ui/(components|navigation|primitives|themes|accessibility))/" }, to: { dependencyTypes: ["core"] } },
    { name: "tools-are-not-imported", comment: "Developer tools are run, never imported by product code.", severity: "error", from: { path: "^src/" }, to: { path: "^tools/" } },
    { name: "workspace-imports-resolve", comment: "An undeclared @tutors import cannot resolve, and a rule about where it points could never fire.", severity: "error", from: { path: "^(src|tools)/" }, to: { couldNotResolve: true, path: "^@tutors/" } },
    { name: "no-circular", comment: "Cycles invalidate the layer boundaries.", severity: "error", from: {}, to: { circular: true } },
    { name: "no-orphans", comment: "Unreachable modules are dead or miswired.", severity: "warn", from: { orphan: true, pathNot: "^(src/apps/(cli/main|reader/(src/routes/|src/lib/index\\.ts|vite\\.config))|tools/)" }, to: {} }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    exclude: { path: "(^|/)(tests|node_modules)/|^src/apps/reader/(\\.svelte-kit|build|static)/" },
    enhancedResolveOptions: { extensions: [".ts", ".js", ".svelte"], exportsFields: ["exports"], conditionNames: ["import", "require", "node", "default"] },
    reporterOptions: { text: { highlightFocused: true } }
  }
};
