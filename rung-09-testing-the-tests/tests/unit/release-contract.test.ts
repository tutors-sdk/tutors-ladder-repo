/**
 * The contract decides the bump: each kind of difference, the bump it needs, and the record of
 * the last release that the comparison reads.
 *
 * The schemas and routes here are small made-up ones, so each test changes one thing and says
 * what it expects of it. The record is written into a temporary copy of the rung's own contract files.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  API_FILE,
  apiChanges,
  bumpBetween,
  bumpProblems,
  contractProblems,
  currentContract,
  GOLDEN_FILE,
  LIVE_ROUTES_DIR,
  messageChanges,
  preferenceChanges,
  appRoutes,
  readerRoutes,
  readReleased,
  RELEASED,
  routeChanges,
  ROUTES_DIR,
  ruleChanges,
  SCHEMA_FILE,
  schemaChanges,
  shapeChanges,
  shapeOf
} from "../../tools/release/contract.ts";
import { ROOT } from "../../tools/release/check.ts";
import { record } from "../../tools/release/record.ts";
import { messageKeys, NOT_PREFERENCES, PREFERENCES, storedKeys, storedPreferences, storedSources, unrecordedPreferences } from "../../tools/release/stored.ts";
import { ENV_CONTRACT_FILE, ENV_EXAMPLE, environmentChanges, environmentContract, envFileFindings, readsIn } from "../../tools/release/environment.ts";
import { destructiveStatements, MIGRATIONS_DIR, migrationHashes, splitStatements } from "../../tools/release/migrations.ts";
import { REALTIME_MESSAGES_FILE, realtimeChanges, realtimeContract, eventsInSource, realtimeProblems } from "../../tools/release/realtime.ts";
import { ENV_CONTRACT } from "@tutors/app-config/env-contract";

const schema = {
  description: "A course.",
  type: "object",
  required: ["id", "title"],
  properties: {
    id: { type: "string" },
    title: { type: "string" },
    kind: { enum: ["talk", "lab"] }
  }
};
const edit = (change: (copy: any) => void) => {
  const copy = structuredClone(schema);
  change(copy);
  return copy;
};
const bumps = (changes: { bump: string }[]) => changes.map((change) => change.bump);

describe("a change to the schema", () => {
  it.each([
    ["a field removed", (s: any) => delete s.properties.title, "major"],
    ["a field retyped", (s: any) => (s.properties.id.type = "number"), "major"],
    ["a field made required", (s: any) => s.required.push("kind"), "major"],
    ["a kind removed", (s: any) => (s.properties.kind.enum = ["talk"]), "major"],
    ["an optional field added", (s: any) => (s.properties.summary = { type: "string" }), "minor"],
    ["a field no longer required", (s: any) => (s.required = ["id"]), "minor"],
    ["a kind added", (s: any) => s.properties.kind.enum.push("note"), "minor"],
    ["a description reworded", (s: any) => (s.description = "A Tutors course."), "patch"]
  ])("%s needs a %s release", (_, change, bump) => {
    expect(bumps(schemaChanges(schema, edit(change)))).toEqual([bump]);
  });

  it("names the field", () => {
    expect(schemaChanges(schema, edit((s) => delete s.properties.title))).toEqual([{ bump: "major", what: "schema /properties/title removed" }]);
  });

  it("finds nothing when nothing changed, whatever order required is in", () => {
    expect(schemaChanges(schema, edit((s) => s.required.reverse()))).toEqual([]);
  });
});

describe("a change to what the generator writes", () => {
  const before = shapeOf({ title: "A course", los: [{ id: "a", hide: false }] });

  it("reads a document as paths and types, the elements of an array together", () => {
    expect(before).toEqual({ "/": ["object"], "/los": ["array"], "/los[]": ["object"], "/los[]/hide": ["boolean"], "/los[]/id": ["string"], "/title": ["string"] });
  });

  it("calls a field no longer written, or written as another type, major", () => {
    const after = shapeOf({ title: 3, los: [{ id: "a" }] });
    expect(shapeChanges(before, after)).toEqual([
      { bump: "major", what: "tutors.json /los[]/hide is no longer written" },
      { bump: "major", what: "tutors.json /title was string, now number" }
    ]);
  });

  it("calls a new field minor", () => {
    expect(shapeChanges(before, shapeOf({ title: "A course", los: [{ id: "a", hide: false, img: "x.png" }] }))).toEqual([{ bump: "minor", what: "tutors.json /los[]/img added" }]);
  });
});

describe("a change to the rules", () => {
  const before = [
    { id: "V001", severity: "error" },
    { id: "V007", severity: "warn" }
  ];

  it.each([
    ["a rule removed", [{ id: "V001", severity: "error" }], "major"],
    ["a rule that now fails a course", [{ id: "V001", severity: "error" }, { id: "V007", severity: "error" }], "major"],
    ["a rule added", [...before, { id: "V012", severity: "info" }], "minor"],
    ["a rule that no longer fails a course", [{ id: "V001", severity: "warn" }, { id: "V007", severity: "warn" }], "minor"],
    ["a warning made information", [{ id: "V001", severity: "error" }, { id: "V007", severity: "info" }], "patch"]
  ])("%s needs a %s release", (_, after, bump) => {
    expect(bumps(ruleChanges(before, after))).toEqual([bump]);
  });
});

describe("a change to a package's exports", () => {
  const before = "## @tutors/model\n\n```ts\nexport function a: () => void\nexport const b: string\n```\n\n## @tutors/cli\n\n```ts\nexport function a: () => number\n```\n";

  it.each([
    ["an export removed", before.replace("export const b: string\n", ""), "major", "export @tutors/model b removed"],
    ["an export whose type changed", before.replace("export const b: string", "export const b: number"), "major", "export @tutors/model b changed"],
    ["an export added", before.replace("export const b: string", "export const b: string\nexport type C = string"), "minor", "export @tutors/model C added"]
  ])("%s needs a %s release", (_, after, bump, what) => {
    expect(apiChanges(before, after)).toEqual([{ bump, what }]);
  });

  it("tells two packages' exports of the same name apart", () => {
    expect(apiChanges(before, before.replace("export function a: () => number", "export function a: () => string"))).toEqual([{ bump: "major", what: "export @tutors/cli a changed" }]);
  });
});

describe("a change to the reader's routes", () => {
  const before = ["/", "/course/[courseid]", "/lab/[courseid]/[...loid]", "/wall/[type]/[courseid]"];

  it.each([
    ["a route removed", before.filter((route) => !route.startsWith("/wall")), "major", "route /wall/[type]/[courseid] removed"],
    ["a route reshaped", before.map((route) => route.replace("[...loid]", "[loid]")), "major", "route /lab/[courseid]/[...loid] reshaped as /lab/[courseid]/[loid]"],
    ["a route renamed", before.map((route) => route.replace("/lab/", "/labs/")), "major", "route /lab/[courseid]/[...loid] removed"],
    ["a route added", [...before, "/search/[courseid]"], "minor", "route /search/[courseid] added"]
  ])("%s needs a %s release", (_, after, bump, what) => {
    expect(routeChanges(before, after)).toContainEqual({ bump, what });
  });

  it("does not count a parameter renamed, which changes no URL", () => {
    expect(routeChanges(before, before.map((route) => route.replace("[courseid]", "[id]")))).toEqual([]);
  });

  it("reads the routes from the reader's route folders, leaving out (group) folders", () => {
    const routes = readerRoutes(ROOT);
    expect(routes).toContain("/");
    expect(routes).toContain("/course/[courseid]");
    expect(routes).toContain("/lab/[courseid]/[...loid]");
    expect(routes.some((route) => route.includes("("))).toBe(false);
  });

  it("reads the server's routes too, from their +server files", () => {
    expect(readerRoutes(ROOT)).toEqual(expect.arrayContaining(["/actor", "/api/me", "/api/courses/[courseid]/locks", "/version"]));
  });

  it("reads Tutors Live's routes after the reader's, each after live:", () => {
    const routes = appRoutes(ROOT);
    expect(routes.slice(0, readerRoutes(ROOT).length)).toEqual(readerRoutes(ROOT));
    expect(routes.filter((route) => route.startsWith("live:"))).toEqual(["live:/", "live:/[courseid]", "live:/version"]);
  });

  it("counts a Live route removed as major, even where the reader has a route of the same shape", () => {
    expect(routeChanges(["/", "live:/", "live:/[courseid]"], ["/", "live:/"])).toEqual([{ bump: "major", what: "route live:/[courseid] removed" }]);
  });
});

describe("a change to the Realtime messages", () => {
  const before = { "lo-event": { courseId: "string", img: "string?", "user.id": "string" } };

  it.each([
    ["an event removed", {}, "major", "realtime event lo-event removed"],
    ["a field removed", { "lo-event": { courseId: "string", img: "string?" } }, "major", "realtime event lo-event no longer carries user.id"],
    ["a field retyped", { "lo-event": { ...before["lo-event"], courseId: "number" } }, "major", "realtime event lo-event field courseId is now number, was string"],
    ["a field made required", { "lo-event": { ...before["lo-event"], img: "string" } }, "major", "realtime event lo-event field img is now string, was string?"],
    ["a field added", { "lo-event": { ...before["lo-event"], "user.avatar": "string" } }, "minor", "realtime event lo-event carries user.avatar"],
    ["an event added", { ...before, "lo-wave": { courseId: "string" } }, "minor", "realtime event lo-wave added"]
  ])("%s needs a %s release", (_, after, bump, what) => {
    expect(realtimeChanges(before, after)).toEqual([{ bump, what }]);
  });

  it("reads the messages from RealtimeMessages, opening each type the file declares into its fields", () => {
    const messages = realtimeContract(ROOT);
    expect(Object.keys(messages)).toEqual(["lo-event"]);
    expect(messages["lo-event"]).toMatchObject({ courseId: "string", img: "string?", icon: "IconType?", isPrivate: "boolean", "user.id": "string", "user.sentiment": "string" });
  });

  it("finds every event the source listens for, and none it does not name", () => {
    expect(Object.keys(eventsInSource(ROOT))).toEqual(["lo-event"]);
    expect(realtimeProblems(ROOT)).toEqual([]);
  });

  it("names an event the source listens for that RealtimeMessages does not", () => {
    const root = rungAt("1.0.0");
    fs.mkdirSync(path.join(root, "src", "services", "community", "src", "services"), { recursive: true });
    fs.writeFileSync(path.join(root, "src", "services", "community", "src", "services", "wave.ts"), 'import { topics } from "@tutors/realtime";\nrealtime.subscribe(topics.platformActivity(), { events: ["lo-wave"], onMessage });\n');
    expect(realtimeProblems(root)).toEqual([
      "realtime event lo-wave is sent or listened for in src/services/community/src/services/wave.ts, and src/services/community/src/types.svelte.ts's RealtimeMessages does not name it"
    ]);
  });
});

describe("a change to the preferences the reader stores", () => {
  const before = { "localStorage.theme": ["classic", "rose", "tutors"], "cookie.locale": ["en", "fr"] };

  it.each([
    ["a preference removed", { "localStorage.theme": before["localStorage.theme"] }, "major", "preference cookie.locale removed"],
    ["a value removed", { ...before, "localStorage.theme": ["classic", "tutors"] }, "major", "preference localStorage.theme no longer accepts 'rose'"],
    ["a preference renamed", { "localStorage.themeName": before["localStorage.theme"], "cookie.locale": before["cookie.locale"] }, "major", "preference localStorage.theme removed"],
    ["a value added", { ...before, "cookie.locale": ["en", "fr", "ga"] }, "minor", "preference cookie.locale accepts 'ga'"],
    ["a preference added", { ...before, "localStorage.fontSize": ["large", "small"] }, "minor", "preference localStorage.fontSize added"]
  ])("%s needs a %s release", (_, after, bump, what) => {
    expect(preferenceChanges(before, after)).toContainEqual({ bump, what });
  });

  it("finds nothing when nothing changed", () => {
    expect(preferenceChanges(before, structuredClone(before))).toEqual([]);
  });

  it("reads each preference's values from the code that defines them", () => {
    const preferences = storedPreferences(ROOT);
    expect(Object.keys(preferences)).toEqual(["cookie.locale", "localStorage.cardStyle", "localStorage.codeTheme", "localStorage.fullWidthReading", "localStorage.modeCurrent", "localStorage.share", "localStorage.theme"]);
    expect(preferences["localStorage.modeCurrent"]).toEqual(["dark", "light"]);
    expect(preferences["localStorage.share"]).toEqual(["false", "true"]);
    expect(preferences["cookie.locale"]).toEqual(["de", "en", "es", "fr", "ga", "it"]);
    expect(preferences["localStorage.codeTheme"]).toContain("auto");
    expect(preferences["localStorage.codeTheme"]!.length).toBeGreaterThan(60);
  });

  it("finds every key the source stores, and the contract knows each of them", () => {
    const keys = [...storedKeys(ROOT).keys()].sort();
    expect(keys).toEqual([...PREFERENCES.map((preference) => preference.key), ...Object.keys(NOT_PREFERENCES)].sort());
    expect(unrecordedPreferences(ROOT)).toEqual([]);
  });

  it("names a key stored that the contract does not record", () => {
    const root = rungAt("1.0.0");
    fs.writeFileSync(path.join(root, "src", "ui", "zoom.ts"), "export const zoom = (level: string) => {\n  localStorage.zoom = level;\n  document.cookie = `zoomed=${level}`;\n};\n");
    expect(unrecordedPreferences(root)).toEqual([
      "src/ui/zoom.ts stores localStorage.zoom, which the release contract does not record; add it to PREFERENCES in tools/release/stored.ts",
      "src/ui/zoom.ts stores cookie.zoomed, which the release contract does not record; add it to PREFERENCES in tools/release/stored.ts"
    ]);
  });

  it("names a key the contract records that nothing stores any more", () => {
    const root = rungAt("1.0.0");
    const file = path.join(root, "src", "platform", "i18n", "src", "index.ts");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("document.cookie = `locale=", "document.cookie = `language="));
    expect(unrecordedPreferences(root)).toEqual([
      "src/platform/i18n/src/index.ts stores cookie.language, which the release contract does not record; add it to PREFERENCES in tools/release/stored.ts",
      "PREFERENCES in tools/release/stored.ts records cookie.locale, but nothing under src/ stores it; if it is gone, take it out, and the release is a major one"
    ]);
  });

  it("names a preference whose values can no longer be found", () => {
    const root = rungAt("1.0.0");
    const file = path.join(root, "src", "ui", "themes", "src", "services", "themes.svelte.ts");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("const displayModes", "const appearances"));
    expect(unrecordedPreferences(root)).toEqual(["tools/release/stored.ts finds no values for localStorage.modeCurrent in src/ui/themes/src/services/themes.svelte.ts; the code moved, so tell PREFERENCES where"]);
  });
});

describe("a change to the message keys", () => {
  it("needs a major release for a key removed or renamed, and a minor for a key added", () => {
    expect(messageChanges(["footer.version", "shell.fullWidth"], ["footer.version", "shell.wide"])).toEqual([
      { bump: "major", what: "message shell.fullWidth removed" },
      { bump: "minor", what: "message shell.wide added" }
    ]);
  });

  it("reads English's keys, every one of them", async () => {
    const en = (await import("../../src/platform/i18n/src/messages/en.ts")).default;
    expect(messageKeys(ROOT)).toEqual(Object.keys(en).sort());
  });
});

describe("the bump", () => {
  it("is the largest part of the version that moved", () => {
    expect(bumpBetween("1.2.3", "2.0.0")).toBe("major");
    expect(bumpBetween("1.2.3", "1.3.0")).toBe("minor");
    expect(bumpBetween("1.2.3", "1.2.4")).toBe("patch");
    expect(bumpBetween("1.2.3", "1.2.3")).toBeUndefined();
    expect(bumpBetween("1.2.3", "1.1.9")).toBeUndefined();
  });

  it("refuses a patch for a removed field, naming the change", () => {
    expect(bumpProblems("1.0.0", "1.0.1", [{ bump: "major", what: "schema /properties/title removed" }])).toEqual([
      "schema /properties/title removed: needs a major release, but 1.0.0 → 1.0.1 is a patch"
    ]);
  });

  it("allows a bump bigger than it needs", () => {
    expect(bumpProblems("1.0.0", "2.0.0", [{ bump: "minor", what: "rule V013 added" }])).toEqual([]);
  });

  it("refuses a version that does not move forward", () => {
    expect(bumpProblems("1.0.0", "1.0.0", [])).toEqual(["package.json's version 1.0.0 is not later than the last release, 1.0.0 (reports/released/)"]);
  });
});

describe("a change to the environment contract", () => {
  const optional = (isPublic = false) => ({ public: isPublic, apps: { reader: "optional" } });
  const before = { PUBLIC_ANON_MODE: optional(true), PRIVATE_AUTH_SECRET: { public: false, apps: { reader: "signed-in" } } };

  it.each([
    ["a variable removed", { PUBLIC_ANON_MODE: before.PUBLIC_ANON_MODE }, "major", "environment variable PRIVATE_AUTH_SECRET removed"],
    ["a variable a deployment needs added", { ...before, PRIVATE_SMTP_URL: { public: false, apps: { reader: "required" } } }, "major", "environment variable PRIVATE_SMTP_URL added, required for the reader"],
    ["an optional variable now needed", { ...before, PUBLIC_ANON_MODE: { public: true, apps: { reader: "required" } } }, "major", "environment variable PUBLIC_ANON_MODE is now required for the reader, was optional"],
    ["a variable another app now needs", { ...before, PUBLIC_ANON_MODE: { public: true, apps: { reader: "optional", live: "signed-in" } } }, "major", "environment variable PUBLIC_ANON_MODE is now read by the live, signed-in"],
    ["a variable made private", { ...before, PUBLIC_ANON_MODE: optional() }, "major", "environment variable PUBLIC_ANON_MODE is now private"],
    ["an optional variable added", { ...before, PRIVATE_SMTP_URL: optional() }, "minor", "environment variable PRIVATE_SMTP_URL added, optional for the reader"],
    ["a needed variable made optional", { ...before, PRIVATE_AUTH_SECRET: optional() }, "minor", "environment variable PRIVATE_AUTH_SECRET is now optional for the reader, was signed-in"],
    ["an app that no longer reads a variable", { ...before, PUBLIC_ANON_MODE: { public: true, apps: {} } }, "minor", "environment variable PUBLIC_ANON_MODE is no longer read by the reader"]
  ])("%s needs a %s release", (_, after, bump, what) => {
    expect(environmentChanges(before, after)).toEqual([{ bump, what }]);
  });

  it("reads the table as the reader imports it", () => {
    const read = environmentContract(ROOT);
    expect(Object.keys(read)).toEqual(Object.keys(ENV_CONTRACT).sort());
    for (const [name, variable] of Object.entries(ENV_CONTRACT as Record<string, { public?: boolean; apps: Record<string, string> }>)) {
      expect(read[name], name).toEqual({ public: variable.public === true, apps: variable.apps });
    }
  });

  it("finds the reads of $app/env, by namespace and by name", () => {
    expect(readsIn("a.ts", 'import * as env from "$app/env/private";\nenv.PRIVATE_X; env.PRIVATE_Y;')).toEqual([
      { file: "a.ts", name: "PRIVATE_X", scope: "private" },
      { file: "a.ts", name: "PRIVATE_Y", scope: "private" }
    ]);
    expect(readsIn("b.ts", 'import { PUBLIC_A, PUBLIC_B as b } from "$app/env/public";')).toEqual([
      { file: "b.ts", name: "PUBLIC_A", scope: "public" },
      { file: "b.ts", name: "PUBLIC_B", scope: "public" }
    ]);
  });

  it("finds a variable .env.example does not name, and ignores one that is commented out", () => {
    expect(envFileFindings(".env.example", "A=\n# B=\n", { A: before.PUBLIC_ANON_MODE, B: before.PUBLIC_ANON_MODE })).toEqual([".env.example has no B= line"]);
  });
});

describe("a change to the migrations", () => {
  it.each([
    ['ALTER TABLE public."t" DROP COLUMN c;', "line 1 drops column t.c"],
    ["alter table t rename column a to b;", "line 1 renames column t.a to b"],
    ["ALTER TABLE t RENAME TO u;", "line 1 renames table t to u"],
    ["ALTER TABLE t ALTER COLUMN c TYPE integer;", "line 1 changes the type of t.c"],
    ["ALTER TABLE t ALTER COLUMN c SET NOT NULL;", "line 1 makes t.c NOT NULL"],
    ["ALTER TABLE t ADD COLUMN c text NOT NULL;", "line 1 adds t.c NOT NULL with no default"],
    ["DROP TABLE IF EXISTS a, b;", "line 1 drops table a"],
    ["-- a comment\nDROP POLICY p ON t;", "line 2 drops policy p on t"],
    ["TRUNCATE t;", "line 1 truncates t"]
  ])("finds what %s removes or narrows", (sql, finding) => {
    expect(destructiveStatements(sql)).toContain(finding);
  });

  it.each([
    "CREATE TABLE t (id text PRIMARY KEY);",
    "ALTER TABLE t ADD COLUMN c text NOT NULL DEFAULT 'x';",
    "ALTER TABLE t ADD COLUMN c text;",
    "CREATE INDEX i ON t (c);",
    "ALTER TABLE t DROP CONSTRAINT k;",
    "SELECT 'DROP TABLE t';",
    "CREATE FUNCTION f() RETURNS void AS $$ BEGIN DROP TABLE t; END $$ LANGUAGE plpgsql;"
  ])("finds nothing destructive in %s", (sql) => {
    expect(destructiveStatements(sql)).toEqual([]);
  });

  it("reads statements as Postgres does, with comments and quoted text left out", () => {
    expect(splitStatements("-- x; y\nSELECT ';'; /* ; */ SELECT 2;").map((statement) => statement.text)).toEqual(["SELECT ''", "SELECT 2"]);
  });

  it("records every migration file in the order they apply, with its SHA-256", () => {
    const hashes = migrationHashes(ROOT);
    expect(Object.keys(hashes)).toEqual(fs.readdirSync(path.join(ROOT, MIGRATIONS_DIR)).filter((name) => name.endsWith(".sql")).sort());
    for (const hash of Object.values(hashes)) expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("finds nothing destructive in the migrations this rung has", () => {
    for (const file of Object.keys(migrationHashes(ROOT))) expect(destructiveStatements(fs.readFileSync(path.join(ROOT, MIGRATIONS_DIR, file), "utf8")), file).toEqual([]);
  });
});

/** A rung with just the files the contract is read from, and a package.json at `version`. */
function rungAt(version: string): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "release-contract-"));
  for (const file of [SCHEMA_FILE, GOLDEN_FILE, API_FILE, ENV_CONTRACT_FILE, ENV_EXAMPLE, REALTIME_MESSAGES_FILE, ...storedSources(ROOT)]) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), path.join(root, file));
  }
  for (const dir of [ROUTES_DIR, LIVE_ROUTES_DIR, MIGRATIONS_DIR]) fs.cpSync(path.join(ROOT, dir), path.join(root, dir), { recursive: true });
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "tutors-rung-2", version }));
  return root;
}

describe("the record of the last release", () => {
  it("is absent before the first release, and then nothing is compared", () => {
    const root = rungAt("1.0.0");
    expect(readReleased(path.join(root, RELEASED))).toBeUndefined();
    expect(contractProblems(root, "1.0.0")).toEqual([]);
  });

  it("reads back as the contract it recorded, at the version it was recorded at", () => {
    const root = rungAt("1.0.0");
    record(root);
    expect(readReleased(path.join(root, RELEASED))).toEqual({ version: "1.0.0", contract: currentContract(root) });
  });

  it("is the same bytes when recorded twice from the same tree", () => {
    const root = rungAt("1.0.0");
    const read = () => fs.readdirSync(path.join(root, RELEASED)).map((name) => fs.readFileSync(path.join(root, RELEASED, name), "utf8"));
    record(root);
    const first = read();
    record(root);
    expect(read()).toEqual(first);
  });

  it("refuses a patch after a field the last release wrote is removed from the schema", () => {
    const root = rungAt("1.0.0");
    record(root);
    const file = path.join(root, SCHEMA_FILE);
    const changed = JSON.parse(fs.readFileSync(file, "utf8"));
    delete changed.$defs.loBase.properties.summary;
    fs.writeFileSync(file, JSON.stringify(changed));

    expect(contractProblems(root, "1.0.1")).toEqual(["schema /$defs/loBase/properties/summary removed: needs a major release, but 1.0.0 → 1.0.1 is a patch"]);
    expect(contractProblems(root, "2.0.0")).toEqual([]);
  });

  it("refuses an edit to a migration the last release recorded, whatever the bump", () => {
    const root = rungAt("1.0.0");
    record(root);
    const file = path.join(root, MIGRATIONS_DIR, "20261216000000_create_reader_tables.sql");
    fs.writeFileSync(file, `${fs.readFileSync(file, "utf8")}\n-- edited\n`);
    expect(contractProblems(root, "2.0.0")).toEqual([
      "operate/supabase/migrations/20261216000000_create_reader_tables.sql was released in 1.0.0 and has been edited since; a database that ran it will not run it again, so put the change in a new migration"
    ]);
    fs.rmSync(file);
    expect(contractProblems(root, "2.0.0")).toEqual(["operate/supabase/migrations/20261216000000_create_reader_tables.sql was released in 1.0.0 and is gone; a released migration is never renamed or removed, so add a new one"]);
  });
});
