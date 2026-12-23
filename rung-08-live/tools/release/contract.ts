/**
 * The contract decides the bump.
 *
 * A version number is a promise about what changed: a major release may break you, a minor one
 * adds something, a patch fixes something. At rung 1 a person chose the number and nothing
 * checked it. From rung 2 the course leaves the process as `tutors.json`, programs we did not
 * write read it, and a wrong number breaks them. So `release:check` compares the contract as
 * it stands with the contract of the last release, works out the smallest bump the difference
 * allows, and refuses a version that bumps less.
 *
 * The contract at this rung is ten things, each read from code that is committed and gated:
 *
 *   the JSON Schema     src/course/types/tutors-json.schema.json   what tutors.json may hold
 *   the shape           tests/contract/golden/minimal-course.json  what the generator writes
 *   the rule codes      ruleCatalogue in @tutors/rules             what validate can say
 *   the API surface     reports/api-surface.md                     what each package exports
 *   the routes          src/apps/{reader,live}/src/routes/         what URLs each app and its server answer
 *   the preferences     stored.ts, from the services that store    what a student's browser keeps
 *   the message keys    src/platform/i18n/src/messages/en.ts       what words the reader can show
 *   the environment     src/platform/app-config/src/env-contract.js  what a deployment sets
 *   the migrations      operate/supabase/migrations/               what the database has run
 *   the realtime        RealtimeMessages in @tutors/community      what a Tutors Live tab is sent (realtime.ts)
 *
 * The last release's copy is `reports/released/`, written by `pnpm release:record` on the
 * release's tag and committed. A first release has none, and needs no comparison.
 *
 * | Change since the last release                                   | Bump  |
 * |------------------------------------------------------------------|-------|
 * | a field removed or retyped; a field made required; a kind gone   | major |
 * | a rule code removed; a rule that now fails a course (→ error)    | major |
 * | an export removed or changed                                     | major |
 * | a route removed or reshaped                                      | major |
 * | a stored preference, or a value it accepts, removed or renamed   | major |
 * | a message key removed or renamed                                 | major |
 * | an environment variable removed or renamed, or a needed one added| major |
 * | a new migration that drops, renames or narrows (migrations.ts)   | major |
 * | a realtime event or field removed or retyped (realtime.ts)       | major |
 * | an optional field or a kind added; a rule code added; an export, | minor |
 * | a route, a preference, an accepted value or a message key added; | minor |
 * | an optional environment variable added; a new migration;         | minor |
 * | a realtime event or field added                                  | minor |
 * | anything else: descriptions, a rule made milder, nothing at all  | patch |
 *
 * One change is refused whatever the bump: a migration the last release recorded that has been
 * edited, renamed or removed (migrations.ts).
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { ruleCatalogue } from "@tutors/rules";
import { environmentChanges, environmentContract, type Variable } from "./environment.ts";
import { destructiveStatements, MIGRATIONS_DIR, migrationHashes } from "./migrations.ts";
import { realtimeChanges, realtimeContract, type RealtimeContract } from "./realtime.ts";
import { messageKeys, storedPreferences, unrecordedPreferences } from "./stored.ts";

export type Bump = "major" | "minor" | "patch";
const RANK: Record<Bump, number> = { patch: 0, minor: 1, major: 2 };

/** One difference from the last release, and the smallest bump that may carry it. */
export interface Change {
  bump: Bump;
  what: string;
}

/** A JSON path pattern, arrays written `[]`, and the JSON types found there. */
export type Shape = Record<string, string[]>;

export interface Rule {
  id: string;
  severity: string;
}

export interface Contract {
  schema: unknown;
  shape: Shape;
  rules: Rule[];
  /** reports/api-surface.md, as written. */
  api: string;
  /**
   * Each app's routes, pages and server endpoints alike, as SvelteKit's folders spell them: the
   * reader's as `/lab/[courseid]/[...loid]` and `/api/me`, Live's after `live:`, as `live:/[courseid]`.
   */
  routes: string[];
  /** Each key the reader stores in the browser, `localStorage.theme` or `cookie.locale`, with the values it accepts. */
  preferences: Record<string, string[]>;
  /** English's message keys; every other language holds the same. */
  messages: string[];
  /** Each environment variable the reader reads, how much a deployment needs it, and whether it is public. */
  environment: Record<string, Variable>;
  /** Each migration file's name, with the SHA-256 of its bytes. */
  migrations: Record<string, string>;
  /** Each Realtime event, with the fields it carries and their types. */
  realtime: RealtimeContract;
}

export const SCHEMA_FILE = path.join("src", "course", "types", "tutors-json.schema.json");
export const GOLDEN_FILE = path.join("tests", "contract", "golden", "minimal-course.json");
export const API_FILE = path.join("reports", "api-surface.md");
export const RELEASED = path.join("reports", "released");
export const ROUTES_DIR = path.join("src", "apps", "reader", "src", "routes");
/** Tutors Live's routes, from rung 8. */
export const LIVE_ROUTES_DIR = path.join("src", "apps", "live", "src", "routes");

/* ---------------- what the contract is today ---------------- */

const typeOf = (value: unknown) => (value === null ? "null" : Array.isArray(value) ? "array" : typeof value);

/** Every path in a JSON document with the types found there; the elements of an array share `[]`. */
export function shapeOf(value: unknown, at = "", shape: Record<string, Set<string>> = {}): Shape {
  (shape[at || "/"] ??= new Set()).add(typeOf(value));
  if (Array.isArray(value)) for (const item of value) shapeOf(item, `${at}[]`, shape);
  else if (value !== null && typeof value === "object") for (const [key, item] of Object.entries(value)) shapeOf(item, `${at}/${key}`, shape);
  return Object.fromEntries(
    Object.keys(shape)
      .sort()
      .map((key) => [key, [...shape[key]!].sort()])
  );
}

/**
 * The reader's routes, read from the folders SvelteKit routes by, so there is no second list to
 * keep in step: a folder with a `+page` file is a URL the reader answers, and from rung 7 a folder
 * with a `+server` file is a URL its server answers (`/actor`, `/api/me`, `/version`). A `(group)`
 * folder groups routes without adding to the URL, so it is left out of the route.
 */
export function readerRoutes(root: string, dir: string = ROUTES_DIR): string[] {
  const routes: string[] = [];
  if (!fs.existsSync(path.join(root, dir))) return routes;
  const visit = (dir: string, segments: string[]) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    if (entries.some((entry) => entry.isFile() && /^\+(page|server)\.(svelte|ts|js)$/.test(entry.name))) routes.push(`/${segments.join("/")}`);
    for (const entry of entries) {
      if (entry.isDirectory()) visit(path.join(dir, entry.name), /^\(.*\)$/.test(entry.name) ? segments : [...segments, entry.name]);
    }
  };
  visit(path.join(root, dir), []);
  return routes.sort();
}

/** The reader's routes, then Tutors Live's, each after `live:`: the URLs the release's two apps answer. */
export const appRoutes = (root: string): string[] => [...readerRoutes(root), ...readerRoutes(root, LIVE_ROUTES_DIR).map((route) => `live:${route}`)];

/** The contract as the rung at `root` stands. */
export function currentContract(root: string): Contract {
  const read = (file: string) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  return {
    schema: read(SCHEMA_FILE),
    shape: shapeOf(read(GOLDEN_FILE)),
    rules: ruleCatalogue.map(({ id, severity }) => ({ id, severity })),
    api: fs.readFileSync(path.join(root, API_FILE), "utf8"),
    routes: appRoutes(root),
    preferences: storedPreferences(root),
    messages: messageKeys(root),
    environment: environmentContract(root),
    migrations: migrationHashes(root),
    realtime: realtimeContract(root)
  };
}

/* ---------------- the record of the last release ---------------- */

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** The files of `reports/released/` for `contract` released as `version`. Same input, same bytes. */
export function recordedFiles(contract: Contract, version: string): Record<string, string> {
  return {
    "release.json": json({ version }),
    "tutors-json.schema.json": json(contract.schema),
    "shape.json": json(contract.shape),
    "rules.json": json(contract.rules),
    "api-surface.md": contract.api,
    "routes.json": json(contract.routes),
    "preferences.json": json(contract.preferences),
    "messages.json": json(contract.messages),
    "environment.json": json(contract.environment),
    "migrations.json": json(contract.migrations),
    "realtime.json": json(contract.realtime)
  };
}

/** The last release's version and contract, or undefined before the first release. */
export function readReleased(dir: string): { version: string; contract: Contract } | undefined {
  if (!fs.existsSync(path.join(dir, "release.json"))) return undefined;
  const read = (file: string) => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
  return {
    version: read("release.json").version,
    contract: {
      schema: read("tutors-json.schema.json"),
      shape: read("shape.json"),
      rules: read("rules.json"),
      api: fs.readFileSync(path.join(dir, "api-surface.md"), "utf8"),
      routes: read("routes.json"),
      preferences: read("preferences.json"),
      messages: read("messages.json"),
      environment: read("environment.json"),
      migrations: read("migrations.json"),
      realtime: read("realtime.json")
    }
  };
}

/* ---------------- the differences ---------------- */

type Difference = { pointer: string; kind: "added" | "removed" | "changed" };
const isPrimitive = (value: unknown) => value === null || typeof value !== "object";

/**
 * Leaf-level differences between two JSON values. Lifted from the mono-repo's
 * `tools/scripts/checks/generator-compare.ts` (`jsonDifferences`) and trimmed: no previews and no
 * matching array elements by id. One change: an array of plain values (`required`, `enum`) is
 * compared as a set, so `/required/title` is added or removed whatever its position.
 */
export function jsonDifferences(base: unknown, candidate: unknown, pointer = ""): Difference[] {
  if (JSON.stringify(base) === JSON.stringify(candidate)) return [];
  if (Array.isArray(base) && Array.isArray(candidate)) {
    if ([...base, ...candidate].every(isPrimitive)) {
      return [
        ...base.filter((item) => !candidate.includes(item)).map((item) => ({ pointer: `${pointer}/${String(item)}`, kind: "removed" as const })),
        ...candidate.filter((item) => !base.includes(item)).map((item) => ({ pointer: `${pointer}/${String(item)}`, kind: "added" as const }))
      ];
    }
    const out: Difference[] = [];
    for (let i = 0; i < Math.max(base.length, candidate.length); i++) {
      if (i >= candidate.length) out.push({ pointer: `${pointer}/${i}`, kind: "removed" });
      else if (i >= base.length) out.push({ pointer: `${pointer}/${i}`, kind: "added" });
      else out.push(...jsonDifferences(base[i], candidate[i], `${pointer}/${i}`));
    }
    return out;
  }
  if (typeOf(base) === "object" && typeOf(candidate) === "object") {
    const a = base as Record<string, unknown>;
    const b = candidate as Record<string, unknown>;
    const out: Difference[] = [];
    for (const key of Object.keys(a)) {
      if (!(key in b)) out.push({ pointer: `${pointer}/${key}`, kind: "removed" });
      else out.push(...jsonDifferences(a[key], b[key], `${pointer}/${key}`));
    }
    for (const key of Object.keys(b)) if (!(key in a)) out.push({ pointer: `${pointer}/${key}`, kind: "added" });
    return out;
  }
  return [{ pointer: pointer || "/", kind: "changed" }];
}

/** Words in a schema that explain and constrain nothing. */
const PROSE = new Set(["title", "description", "$comment", "examples"]);

/** What one difference between two schemas means to a program reading tutors.json. */
function schemaChange({ pointer, kind }: Difference): Change {
  const segments = pointer.split("/");
  const [parent, last] = [segments.at(-2), segments.at(-1)];
  const where = `schema ${pointer}`;
  if (parent === "properties" || parent === "$defs") {
    return kind === "removed" ? { bump: "major", what: `${where} removed` } : kind === "added" ? { bump: "minor", what: `${where} added` } : { bump: "major", what: `${where} changed` };
  }
  if (parent === "required") return kind === "added" ? { bump: "major", what: `${where}: now required` } : { bump: "minor", what: `${where}: no longer required` };
  if (parent === "enum") return kind === "added" ? { bump: "minor", what: `${where}: value added` } : { bump: "major", what: `${where}: value removed` };
  if (PROSE.has(last ?? "")) return { bump: "patch", what: `${where} reworded` };
  return { bump: "major", what: `${where} ${kind}` };
}

export const schemaChanges = (released: unknown, current: unknown): Change[] => jsonDifferences(released, current).map(schemaChange);

export function shapeChanges(released: Shape, current: Shape): Change[] {
  const changes: Change[] = [];
  for (const [at, types] of Object.entries(released)) {
    const now = current[at];
    if (now === undefined) changes.push({ bump: "major", what: `tutors.json ${at} is no longer written` });
    else if (now.join() !== types.join()) changes.push({ bump: "major", what: `tutors.json ${at} was ${types.join("|")}, now ${now.join("|")}` });
  }
  for (const at of Object.keys(current)) if (!(at in released)) changes.push({ bump: "minor", what: `tutors.json ${at} added` });
  return changes;
}

export function ruleChanges(released: readonly Rule[], current: readonly Rule[]): Change[] {
  const changes: Change[] = [];
  for (const rule of released) {
    const now = current.find((candidate) => candidate.id === rule.id);
    if (now === undefined) changes.push({ bump: "major", what: `rule ${rule.id} removed` });
    else if (now.severity !== rule.severity) {
      const bump: Bump = now.severity === "error" ? "major" : rule.severity === "error" ? "minor" : "patch";
      changes.push({ bump, what: `rule ${rule.id} is now ${now.severity}, was ${rule.severity}` });
    }
  }
  for (const rule of current) if (!released.some((candidate) => candidate.id === rule.id)) changes.push({ bump: "minor", what: `rule ${rule.id} added` });
  return changes;
}

/** Each export in an api-surface report, keyed `@tutors/pkg name`, with its line. */
export function exportsIn(report: string): Map<string, string> {
  const found = new Map<string, string>();
  let pkg = "";
  for (const line of report.split(/\r?\n/)) {
    if (line.startsWith("## ")) pkg = line.slice(3).trim();
    const name = /^export \w+ ([\w$]+)/.exec(line)?.[1];
    if (name !== undefined) found.set(`${pkg} ${name}`, line);
  }
  return found;
}

export function apiChanges(released: string, current: string): Change[] {
  const [before, after] = [exportsIn(released), exportsIn(current)];
  const changes: Change[] = [];
  for (const [key, line] of before) {
    const now = after.get(key);
    if (now === undefined) changes.push({ bump: "major", what: `export ${key} removed` });
    else if (now !== line) changes.push({ bump: "major", what: `export ${key} changed` });
  }
  for (const key of after.keys()) if (!before.has(key)) changes.push({ bump: "minor", what: `export ${key} added` });
  return changes;
}

/** A route's shape: what a URL must look like to match it. A parameter's name is not part of the URL. */
const shapeOfRoute = (route: string) => route.replace(/\[\[[^\]]+\]\]/g, "[[]]").replace(/\[\.\.\.[^\]]+\]/g, "[...]").replace(/\[[^\].]+\]/g, "[]");
/** The words of a route, without its parameters: `/lab` for `/lab/[courseid]/[...loid]`. Two routes with the same words are one route reshaped. */
const wordsOfRoute = (route: string) => route.split("/").filter((segment) => segment !== "" && !segment.startsWith("[")).join("/");

/**
 * A route removed, or the same words taking different parameters, breaks every link and bookmark
 * to it: major. A new route breaks nothing: minor. Renaming a parameter changes no URL.
 */
export function routeChanges(released: readonly string[], current: readonly string[]): Change[] {
  const changes: Change[] = [];
  const shapes = new Set(current.map(shapeOfRoute));
  const releasedShapes = new Set(released.map(shapeOfRoute));
  for (const route of released) {
    if (shapes.has(shapeOfRoute(route))) continue;
    const now = current.find((candidate) => wordsOfRoute(candidate) === wordsOfRoute(route) && !releasedShapes.has(shapeOfRoute(candidate)));
    changes.push(now === undefined ? { bump: "major", what: `route ${route} removed` } : { bump: "major", what: `route ${route} reshaped as ${now}` });
  }
  for (const route of current) {
    if (releasedShapes.has(shapeOfRoute(route))) continue;
    const reshaped = released.some((before) => wordsOfRoute(before) === wordsOfRoute(route) && !shapes.has(shapeOfRoute(before)));
    if (!reshaped) changes.push({ bump: "minor", what: `route ${route} added` });
  }
  return changes;
}

/**
 * A key or a value the last release stored and this one no longer reads loses what a student
 * chose: major. Renaming one is removing it and adding another. A new key or value breaks nothing
 * already stored: minor.
 */
export function preferenceChanges(released: Record<string, string[]>, current: Record<string, string[]>): Change[] {
  const changes: Change[] = [];
  for (const [key, values] of Object.entries(released)) {
    const now = current[key];
    if (now === undefined) {
      changes.push({ bump: "major", what: `preference ${key} removed` });
      continue;
    }
    for (const value of values) if (!now.includes(value)) changes.push({ bump: "major", what: `preference ${key} no longer accepts '${value}'` });
    for (const value of now) if (!values.includes(value)) changes.push({ bump: "minor", what: `preference ${key} accepts '${value}'` });
  }
  for (const key of Object.keys(current)) if (!(key in released)) changes.push({ bump: "minor", what: `preference ${key} added` });
  return changes;
}

/** A message key removed takes its words away from whatever asked for it: major. A key added: minor. */
export function messageChanges(released: readonly string[], current: readonly string[]): Change[] {
  return [
    ...released.filter((key) => !current.includes(key)).map((key) => ({ bump: "major" as const, what: `message ${key} removed` })),
    ...current.filter((key) => !released.includes(key)).map((key) => ({ bump: "minor" as const, what: `message ${key} added` }))
  ];
}

/**
 * A new migration is a change to the database: minor when it only adds, major for each statement
 * that removes or narrows something the previous release may still use (migrations.ts). `root` is
 * where the new migrations' SQL is read from.
 */
export function migrationChanges(released: Record<string, string>, current: Record<string, string>, root: string): Change[] {
  return Object.keys(current)
    .filter((file) => !(file in released))
    .flatMap((file): Change[] => {
      const destructive = destructiveStatements(fs.readFileSync(path.join(root, MIGRATIONS_DIR, file), "utf8"));
      return destructive.length === 0
        ? [{ bump: "minor" as const, what: `migration ${file} added` }]
        : destructive.map((what) => ({ bump: "major" as const, what: `migration ${file} ${what}, which the previous release may still use` }));
    });
}

/** A migration the last release recorded is never edited, renamed or removed: a database that ran it will not run it again. */
export function releasedMigrationProblems(released: Record<string, string>, current: Record<string, string>, version: string): string[] {
  return Object.entries(released).flatMap(([file, sha256]) => {
    const where = `${MIGRATIONS_DIR.split(path.sep).join("/")}/${file}`;
    if (current[file] === undefined) return [`${where} was released in ${version} and is gone; a released migration is never renamed or removed, so add a new one`];
    if (current[file] !== sha256) return [`${where} was released in ${version} and has been edited since; a database that ran it will not run it again, so put the change in a new migration`];
    return [];
  });
}

export function contractChanges(released: Contract, current: Contract, root: string): Change[] {
  return [
    ...schemaChanges(released.schema, current.schema),
    ...shapeChanges(released.shape, current.shape),
    ...ruleChanges(released.rules, current.rules),
    ...apiChanges(released.api, current.api),
    ...routeChanges(released.routes, current.routes),
    ...preferenceChanges(released.preferences, current.preferences),
    ...messageChanges(released.messages, current.messages),
    ...environmentChanges(released.environment, current.environment),
    ...migrationChanges(released.migrations, current.migrations, root),
    ...realtimeChanges(released.realtime, current.realtime)
  ];
}

/* ---------------- the bump ---------------- */

const parts = (version: string) => version.split(".").map(Number) as [number, number, number];

/** The kind of release `from` → `to` is, or undefined when `to` is not later than `from`. */
export function bumpBetween(from: string, to: string): Bump | undefined {
  const [a, b] = [parts(from), parts(to)];
  if (b[0] !== a[0]) return b[0] > a[0] ? "major" : undefined;
  if (b[1] !== a[1]) return b[1] > a[1] ? "minor" : undefined;
  return b[2] > a[2] ? "patch" : undefined;
}

/** One line for each change the version's bump is too small to carry, or for a version that does not move forward. */
export function bumpProblems(releasedVersion: string, version: string, changes: readonly Change[]): string[] {
  const bump = bumpBetween(releasedVersion, version);
  if (bump === undefined) return [`package.json's version ${version} is not later than the last release, ${releasedVersion} (reports/released/)`];
  return changes
    .filter((change) => RANK[change.bump] > RANK[bump])
    .map((change) => `${change.what}: needs a ${change.bump} release, but ${releasedVersion} → ${version} is a ${bump}`);
}

/**
 * The contract problems of releasing the rung at `root` as `version`. A key stored in the browser
 * that the contract does not record is one at every release, the first included, and until it is
 * put right the contract cannot be read truly, so nothing else is judged. The bump is judged only
 * once there is a last release, and so is a released migration that has been edited.
 */
export function contractProblems(root: string, version: string): string[] {
  const unrecorded = unrecordedPreferences(root);
  const released = readReleased(path.join(root, RELEASED));
  // A version that is not X.Y.Z has its own line from releaseProblems; there is no bump to judge.
  if (unrecorded.length > 0 || released === undefined || !/^\d+\.\d+\.\d+$/.test(version)) return unrecorded;
  const current = currentContract(root);
  return [
    ...releasedMigrationProblems(released.contract.migrations, current.migrations, released.version),
    ...bumpProblems(released.version, version, contractChanges(released.contract, current, root))
  ];
}
