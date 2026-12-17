/**
 * The course model stays independent, browser code stays free of Node builtins, and from rung 5
 * the reader's layers point one way: apps compose services and UI; UI goes components →
 * navigation → primitives → themes and accessibility; services and platform never import UI.
 * Rung 6 adds the bottom of the UI: `ui/themes` and `ui/accessibility` import no other UI.
 *
 * Rung 7 gives the reader a server, and the rules that keep it a boundary:
 *
 *   - nothing a browser loads can reach a server module (the reader's hooks.server.ts, lib/server and
 *     `+server.ts` routes, the identity adapter's server half) or `$app/env/private`;
 *   - a database client is made in two places only: the anonymous one browsers use
 *     (`services/community`) and the service client of the reader's server (`lib/server`);
 *   - the identity provider (Better Auth) is imported only by its adapter (`services/identity/sveltekit`);
 *   - platform packages still import no service: `@tutors/rbac` is handed its lock store by the app
 *     rather than importing the two services upstream's lock store reaches into.
 *
 * Rung 8 adds a second application, Tutors Live (`src/apps/live`), and with it one more rule:
 *
 *   - an app imports no other app. Live is built from the same packages as the reader and never from
 *     the reader itself; whatever both need belongs in a package below them both.
 *
 * Presence's server half (`services/community/src/services/*.server.ts`) joins the server-only
 * modules, and Realtime is a port (`services/community/realtime`) whose Supabase adapter is the one
 * module that drives Supabase's channels, apart from the whiteboard editor's shared board (Rule 0063, in
 * tests/bdd/features/apps.feature).
 *
 * Resolution follows each workspace package's `exports`. Without `exportsFields` and
 * `conditionNames` a subpath import such as `@tutors/ui-primitives/utils/sanitize` is left
 * unresolved, and a rule about where it points can never fire.
 */
/** Packages a browser loads. The reader's own server modules are kept out of its bundles by the rules below. */
const BROWSER = "^src/(apps/(reader|live)|course/quiz|platform/(runes|i18n|rbac|identity|logger|runtime|privacy)|services/(course|data|community|identity/connect)|ui/(components|navigation|primitives|themes|accessibility))/";

/** What only an app's server runs. */
const SERVER_ONLY = "^src/(apps/(reader|live)/src/(hooks\\.server\\.ts|lib/server/|routes/.*\\+server\\.ts$)|services/identity/sveltekit/src/(index|better-auth)\\.server\\.ts|services/community/src/services/[^/]+\\.server\\.ts)";

/** Where the browser starts: the client hooks, and every page, layout and component the router loads. */
const BROWSER_ENTRY = "^src/apps/(reader|live)/src/(hooks\\.client\\.ts|routes/.*\\+(page|layout)\\.(svelte|ts))$";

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
    { name: "apps-import-no-other-app", comment: "Rung 8: an app is built from packages, never from another app. Tutors Live shares the reader's packages and imports nothing of the reader.", severity: "error", from: { path: "^src/apps/([^/]+)/" }, to: { path: "^src/apps/", pathNot: "^src/apps/$1/" } },
    { name: "browser-packages-do-not-import-generator", comment: "Browser code cannot import the Node file-system generator.", severity: "error", from: { path: BROWSER }, to: { path: "^src/course/generator/" } },
    { name: "browser-packages-use-no-node-builtin", comment: "Browser packages cannot import Node builtins.", severity: "error", from: { path: BROWSER }, to: { dependencyTypes: ["core"] } },
    { name: "browser-reaches-no-server-module", comment: "Rung 7: nothing a browser loads may reach a module only an app's server runs; it would carry the server's secrets and its service key into a bundle.", severity: "error", from: { path: BROWSER_ENTRY }, to: { path: SERVER_ONLY, reachable: true } },
    { name: "private-env-only-on-the-server", comment: "Rung 7: the server's own variables (`$app/env/private`) are read only by modules only the server runs.", severity: "error", from: { pathNot: SERVER_ONLY }, to: { path: "^\\$app/env/private$" } },
    { name: "database-client-in-two-places", comment: "Rung 7: a database client is made by the anonymous client browsers use (services/community) and by the reader's server (lib/server), nowhere else.", severity: "error", from: { pathNot: "^src/(services/community/|apps/reader/src/lib/server/)" }, to: { path: "(^|/)@supabase[/+]" } },
    { name: "identity-provider-only-in-its-adapter", comment: "Rung 7: Better Auth is an implementation detail of services/identity/sveltekit; everything else speaks @tutors/identity.", severity: "error", from: { pathNot: "^src/services/identity/sveltekit/" }, to: { path: "(^|/)better-auth($|[/@])" } },
    { name: "tools-are-not-imported", comment: "Developer tools are run, never imported by product code.", severity: "error", from: { path: "^src/" }, to: { path: "^tools/" } },
    { name: "workspace-imports-resolve", comment: "An undeclared @tutors import cannot resolve, and a rule about where it points could never fire.", severity: "error", from: { path: "^(src|tools)/" }, to: { couldNotResolve: true, path: "^@tutors/" } },
    { name: "no-circular", comment: "Cycles invalidate the layer boundaries.", severity: "error", from: {}, to: { circular: true } },
    { name: "no-orphans", comment: "Unreachable modules are dead or miswired.", severity: "warn", from: { orphan: true, pathNot: "^(src/apps/(cli/main|reader/(src/routes/|src/lib/index\\.ts|src/(hooks\\.server|env|app\\.d)\\.|vite\\.config)|live/(src/routes/|src/lib/index\\.ts|src/(hooks\\.(server|client)|env|app\\.d)\\.|vite\\.config))|src/platform/privacy/|tools/)" }, to: {} }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    exclude: { path: "(^|/)tests/|^src/apps/(reader|live)/(\\.svelte-kit|build|static)/" },
    enhancedResolveOptions: { extensions: [".ts", ".js", ".svelte"], exportsFields: ["exports"], conditionNames: ["import", "require", "node", "default"] },
    reporterOptions: { text: { highlightFocused: true } }
  }
};
