/**
 * Binds tests/bdd/features/data.feature.
 *
 * The migrations run on PGlite, from the baseline a fresh Supabase project starts with
 * (tools/scripts/checks/data-schema.ts). A role is asked as PostgREST asks it: `set local role` inside a
 * transaction. The layer rules are asked through dependency-cruiser's own API, over the real tree and
 * over a few probe files written to a scratch folder that mirrors the reader's layout.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import type { PGlite } from "@electric-sql/pglite";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cruise, type IReporterOutput } from "dependency-cruiser";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, expect, vi } from "vitest";
import { ENV_CONTRACT } from "@tutors/app-config/env-contract";
import { dataInventory } from "@tutors/privacy";
import {
  accessFindings,
  dataAccessIn,
  applyMigrations,
  baselineDatabase,
  discoverDataAccess,
  migratedDatabase,
  readCatalog,
  REPO_ROOT,
  repoMigrations,
  type Catalog
} from "../../../tools/scripts/checks/data-schema.ts";
import { mintKey } from "../../../tools/supabase-keys.ts";
import { startRest, type RestServer } from "../../security/support/rest.ts";
import { rows } from "../../security/support/reader.ts";

const feature = await loadFeature("tests/bdd/features/data.feature");
vi.setConfig({ testTimeout: 120_000 });

type Role = "anon" | "authenticated" | "service_role";

/** One row per table, written as the owner before each scenario. */
const SEED = `
  insert into public."tutors-connect-users" (github_id, full_name, email) values ('student', 'Student', 'student@example.com');
  insert into public."tutors-connect-profiles" ("tutorId", profile) values ('student', '[{"id":"course-a"}]');
  insert into public."tutors-connect-courses" (course_id, visit_count, course_record) values ('course-a', 1, '{"title":"Course A"}');
  insert into public.tutors_content_locks (course_id, lo_route, locked, locked_by) values ('course-a', '/topic/course-a/topic-01', true, 'lecturer');
  insert into public."tutors-connect-latest" (course_id, student_id, payload, received_at) values ('course-a', 'student', '{"title":"Topic 01"}', now());
  insert into public.whiteboard_scenes (room_id, elements) values ('wb-course-a--whiteboard-course-a-topic-01-board', '[{"id":"a"}]');
  insert into public.realtime_settings (id) values (true);
  insert into public.realtime_budget (day, sent) values ('2026-12-16', 10);
  insert into public.realtime_watchers (topic, watcher) values ('course-a', 'tab-1');
`;

/** An insert, an update and a delete for each table, as a role would try them. */
const WRITES: Record<string, string[]> = {
  "tutors-connect-users": [
    `insert into public."tutors-connect-users" (github_id, full_name) values ('intruder', 'Intruder')`,
    `update public."tutors-connect-users" set full_name = 'Changed' where github_id = 'student'`,
    `delete from public."tutors-connect-users" where github_id = 'student'`
  ],
  "tutors-connect-profiles": [
    `insert into public."tutors-connect-profiles" ("tutorId", profile) values ('intruder', '[]')`,
    `update public."tutors-connect-profiles" set profile = '[]' where "tutorId" = 'student'`,
    `delete from public."tutors-connect-profiles" where "tutorId" = 'student'`
  ],
  "tutors-connect-courses": [
    `insert into public."tutors-connect-courses" (course_id, visit_count) values ('made-up', 99)`,
    `update public."tutors-connect-courses" set visit_count = 1000000 where course_id = 'course-a'`,
    `delete from public."tutors-connect-courses" where course_id = 'course-a'`
  ],
  tutors_content_locks: [
    `insert into public.tutors_content_locks (course_id, lo_route, locked, locked_by) values ('course-a', '/topic/course-a/topic-02', true, 'student')`,
    `update public.tutors_content_locks set locked = false where course_id = 'course-a'`,
    `delete from public.tutors_content_locks where course_id = 'course-a'`
  ],
  "tutors-connect-latest": [
    `insert into public."tutors-connect-latest" (course_id, student_id, payload) values ('course-a', 'impostor', '{"title":"Somewhere"}')`,
    `update public."tutors-connect-latest" set payload = '{"title":"Elsewhere"}' where student_id = 'student'`,
    `delete from public."tutors-connect-latest" where student_id = 'student'`
  ],
  whiteboard_scenes: [
    `insert into public.whiteboard_scenes (room_id, elements) values ('wb-course-a-made-up', '[]')`,
    `update public.whiteboard_scenes set elements = '[]' where room_id like 'wb-course-a%'`,
    `delete from public.whiteboard_scenes where room_id like 'wb-course-a%'`
  ],
  realtime_settings: [
    `insert into public.realtime_settings (id) values (true) on conflict do nothing`,
    `update public.realtime_settings set live_daily_budget = 999999999 where id`,
    `delete from public.realtime_settings where id`
  ],
  realtime_budget: [
    `insert into public.realtime_budget (day, sent) values ('2026-12-17', 0)`,
    `update public.realtime_budget set sent = 0 where day = '2026-12-16'`,
    `delete from public.realtime_budget where day = '2026-12-16'`
  ],
  realtime_watchers: [
    `insert into public.realtime_watchers (topic, watcher) values ('tutors-all-course-access', 'tab-2')`,
    `update public.realtime_watchers set seen_at = now() where watcher = 'tab-1'`,
    `delete from public.realtime_watchers where watcher = 'tab-1'`
  ]
};

const TABLES = Object.keys(WRITES);

/** Run `sql` as `role`, as PostgREST would: the role, inside its own transaction. */
async function as(db: PGlite, role: Role, sql: string): Promise<{ ok: true; affected: number; rows: unknown[] } | { ok: false; code: string }> {
  try {
    return await db.transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      const result = await tx.query(sql);
      return { ok: true as const, affected: result.affectedRows ?? 0, rows: result.rows };
    });
  } catch (cause) {
    return { ok: false, code: String((cause as { code?: string }).code ?? cause) };
  }
}

async function snapshot(db: PGlite): Promise<string> {
  const all: Record<string, unknown> = {};
  for (const table of TABLES) all[table] = await rows(db, table);
  return JSON.stringify(all);
}

// One migrated database for the role scenarios, reseeded before each.
const db = await migratedDatabase();
let rest: RestServer | undefined;
afterAll(async () => {
  await rest?.close();
  await db.close();
});

async function reseed(): Promise<void> {
  for (const table of TABLES) await db.exec(`delete from public."${table}"`);
  await db.exec(SEED);
}

// The layer rules, as dependency-cruiser reads them from .dependency-cruiser.cjs.
const config = createRequire(import.meta.url)(join(REPO_ROOT, ".dependency-cruiser.cjs")) as { forbidden: unknown[]; options: Record<string, unknown> };

async function violations(paths: string[], baseDir: string): Promise<{ rule: string; from: string; to: string }[]> {
  const result: IReporterOutput = await cruise(paths, {
    ...config.options,
    baseDir,
    validate: true,
    ruleSet: { forbidden: config.forbidden }
  } as never);
  const output = result.output as { summary: { violations: { rule: { name: string; severity: string }; from: string; to: string }[] } };
  return output.summary.violations.filter((v) => v.rule.severity === "error").map((v) => ({ rule: v.rule.name, from: v.from, to: v.to }));
}

describeFeature(feature, ({ Rule }) => {
  Rule(
    "The database shall let the public key read only content locks, the course catalogue and the latest activity students share, and write nothing but a Tutors Live tab's report that it is watching; shall let a signed-in Supabase session do nothing; and shall let only the service role write.",
    ({ RuleScenario, RuleScenarioOutline }) => {
      RuleScenario("every migration applies to a fresh project", ({ Given, When, Then, And }) => {
        let fresh: PGlite;
        let failure: unknown;
        Given("a fresh Supabase database", async () => {
          fresh = await baselineDatabase();
        });
        When("every migration in operate/supabase/migrations is applied in name order", async () => {
          const migrations = repoMigrations();
          expect(migrations.map((m) => m.file)).toEqual([...migrations.map((m) => m.file)].sort());
          expect(migrations.length).toBeGreaterThan(0);
          try {
            await applyMigrations(fresh, migrations);
          } catch (cause) {
            failure = cause;
          }
        });
        Then("no migration shall fail", () => {
          expect(failure).toBeUndefined();
        });
        And("every table in public shall have row-level security on", async () => {
          const tables = await fresh.query<{ relname: string; relrowsecurity: boolean }>(
            "select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname"
          );
          expect(tables.rows.map((t) => t.relname).sort()).toEqual([...TABLES].sort());
          for (const table of tables.rows) expect(table.relrowsecurity, table.relname).toBe(true);
          await fresh.close();
        });
      });

      RuleScenarioOutline("<role> reads <table>", ({ Given, When, Then }, variables) => {
        let read: Awaited<ReturnType<typeof as>>;
        Given("the migrated database, holding a row in every table", reseed);
        When('<role> reads "<table>"', async () => {
          read = await as(db, variables.role as Role, `select * from public."${variables.table}"`);
        });
        Then("the read shall <outcome>", async () => {
          if (variables.outcome === "see every row") {
            expect(read.ok).toBe(true);
            expect((read as { rows: unknown[] }).rows).toHaveLength((await rows(db, variables.table)).length);
          } else {
            expect(read).toEqual({ ok: false, code: "42501" });
          }
        });
      });

      RuleScenarioOutline("<role> writes to <table>", ({ Given, When, Then }, variables) => {
        const results: Awaited<ReturnType<typeof as>>[] = [];
        let before = "";
        Given("the migrated database, holding a row in every table", async () => {
          await reseed();
          before = await snapshot(db);
        });
        When('<role> inserts, updates and deletes in "<table>"', async () => {
          results.length = 0;
          for (const sql of WRITES[variables.table]!) results.push(await as(db, variables.role as Role, sql));
        });
        Then("every write shall <outcome>", async () => {
          if (variables.outcome === "succeed") {
            for (const result of results) expect(result.ok && result.affected).toBeGreaterThan(0);
          } else {
            // Refused outright: no privilege. A policy that only filtered rows would show as 0 affected.
            for (const result of results) expect(result).toEqual({ ok: false, code: "42501" });
            expect(await snapshot(db)).toBe(before);
          }
        });
      });

      RuleScenarioOutline("<role> calls <function>", ({ Given, When, Then }, variables) => {
        const CALLS: Record<string, string> = {
          realtime_watch: "select public.realtime_watch('course-a', 'tab-9') as result",
          realtime_claim_live_publish: "select public.realtime_claim_live_publish('course-a') as result"
        };
        let result: Awaited<ReturnType<typeof as>>;
        Given("the migrated database, holding a row in every table", reseed);
        When('<role> calls "<function>"', async () => {
          result = await as(db, variables.role as Role, CALLS[variables.function]!);
        });
        Then("the call shall <outcome>", () => {
          if (variables.outcome === "succeed") {
            expect(result.ok).toBe(true);
            expect(((result as { rows: { result: { tier?: string } }[] }).rows[0]!.result).tier).toBe("normal");
          } else {
            expect(result).toEqual({ ok: false, code: "42501" });
          }
        });
      });

      RuleScenario("the public key over HTTP, as a browser holds it", ({ Given, When, And, Then }) => {
        const answers: { status: number; error: unknown }[] = [];
        let before = "";
        // Untyped: the test names tables and columns as a browser would, with no generated schema types.
        let browser: SupabaseClient;
        Given("the migrated database, behind a Supabase-shaped HTTP API", async () => {
          await reseed();
          before = await snapshot(db);
          rest ??= await startRest(db);
          browser = createClient(rest.url, mintKey("anon"), { auth: { persistSession: false } });
        });
        When('a browser with the public key tries to lock {string} in the lecturer\'s course', async (_ctx, topic: string) => {
          const { status, error } = await browser
            .from("tutors_content_locks")
            .upsert({ course_id: "course-a", lo_route: `/topic/course-a/${topic}`, locked: false, locked_by: "student" }, { onConflict: "course_id,lo_route" });
          answers.push({ status, error });
        });
        And("a browser with the public key tries to change the student's row", async () => {
          const { status, error } = await browser.from("tutors-connect-users").update({ full_name: "Changed" }).eq("github_id", "student");
          answers.push({ status, error });
        });
        Then("both shall be refused", () => {
          expect(answers).toHaveLength(2);
          for (const answer of answers) {
            expect(answer.status).toBe(401);
            expect(answer.error).toMatchObject({ code: "42501" });
          }
        });
        And("no table shall have changed", async () => {
          expect(await snapshot(db)).toBe(before);
        });
      });
    }
  );

  Rule("The reader shall keep the server's secrets, and every module that holds or reads them, out of everything a browser loads.", ({ RuleScenario }) => {
    RuleScenario("the environment contract", ({ Given, Then, And }) => {
      const contract = ENV_CONTRACT as Record<string, { public?: boolean; secret?: boolean }>;
      Given("the reader's environment contract", () => {
        expect(Object.keys(contract).length).toBeGreaterThan(0);
      });
      Then("every secret shall be private, and named PRIVATE_", () => {
        const secrets = Object.entries(contract).filter(([, v]) => v.secret);
        expect(secrets.map(([name]) => name).sort()).toEqual(["PRIVATE_AUTH_GITHUB_ID", "PRIVATE_AUTH_GITHUB_SECRET", "PRIVATE_AUTH_SECRET", "PRIVATE_SUPABASE_SERVICE_ROLE_KEY"]);
        for (const [name, v] of secrets) {
          expect(name.startsWith("PRIVATE_"), name).toBe(true);
          expect(v.public, name).not.toBe(true);
        }
      });
      And("every public variable shall be named PUBLIC_ and hold nothing secret", () => {
        for (const [name, v] of Object.entries(contract)) {
          expect(name.startsWith("PUBLIC_"), name).toBe(v.public === true);
          if (v.public) expect(v.secret, name).not.toBe(true);
        }
      });
    });

    RuleScenario("the layer rules hold, and would catch a breach", ({ Given, Then, And }) => {
      let scratch = "";
      const probe = async (file: string, source: string) => {
        const path = join(scratch, file);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, source);
        return violations([file], scratch);
      };
      Given("the layer rules", () => {
        expect(config.forbidden.length).toBeGreaterThan(0);
        scratch = mkdtempSync(join(tmpdir(), "tutors-layers-"));
        // The server module a page might reach for, where the reader keeps it.
        mkdirSync(join(scratch, "src/apps/reader/src/lib/server/api"), { recursive: true });
        writeFileSync(join(scratch, "src/apps/reader/src/lib/server/api/store.ts"), "export const serviceKey = 'held by the server';\n");
      });
      Then("the reader's source shall break none of them", async () => {
        expect(await violations(["src", "tools"], REPO_ROOT)).toEqual([]);
      });
      And("a page that imports the server's database module shall break {string}", async (_ctx, rule: string) => {
        const found = await probe("src/apps/reader/src/routes/probe/+page.ts", 'import { serviceKey } from "../../lib/server/api/store.ts";\nexport const load = () => ({ serviceKey });\n');
        expect(found.map((v) => v.rule)).toContain(rule);
      });
      And("a page that imports the server's private variables shall break {string}", async (_ctx, rule: string) => {
        const found = await probe("src/apps/reader/src/routes/probe-env/+page.ts", 'import * as env from "$app/env/private";\nexport const load = () => ({ env });\n');
        expect(found.map((v) => v.rule)).toContain(rule);
      });
      And("a page that makes its own database client shall break {string}", async (_ctx, rule: string) => {
        const found = await probe("src/apps/reader/src/routes/probe-db/+page.ts", 'import { createClient, type SupabaseClient } from "@supabase/supabase-js";\nexport const load = () => ({ createClient });\n');
        expect(found.map((v) => v.rule)).toContain(rule);
      });
      And("a page that imports Better Auth shall break {string}", async (_ctx, rule: string) => {
        try {
          const found = await probe("src/apps/reader/src/routes/probe-auth/+page.ts", 'import { betterAuth } from "better-auth";\nexport const load = () => ({ betterAuth });\n');
          expect(found.map((v) => v.rule)).toContain(rule);
        } finally {
          rmSync(scratch, { recursive: true, force: true });
        }
      });
    });
  });

  Rule(
    "The reader shall name, in its privacy inventory, every table the migrations create, and every personal column it names shall exist; and every table and database function the code uses shall be one a migration creates.",
    ({ RuleScenario }) => {
      RuleScenario("the inventory and the code against the migrated schema", ({ Given, Then, And }) => {
        let catalog: Catalog;
        Given("the schema every migration builds", async () => {
          catalog = await readCatalog(db);
        });
        Then("every table in public shall have an entry in the privacy inventory", () => {
          expect(dataInventory.map((entry) => entry.table).sort()).toEqual(Object.keys(catalog.tables).sort());
        });
        And("every entry shall name a table, and personal columns, that exist", () => {
          for (const entry of dataInventory) {
            const columns = catalog.tables[entry.table];
            expect(columns, entry.table).toBeDefined();
            for (const field of entry.piiFields) expect(columns, `${entry.table}.${field}`).toContain(field);
          }
        });
        And("every table the code names in a query shall exist", () => {
          const access = discoverDataAccess();
          // The Live budget's three tables are reached only through its functions, never by name.
          expect(Object.keys(access.tables).sort()).toEqual(TABLES.filter((table) => !table.startsWith("realtime_")).sort());
          expect(accessFindings(access, catalog).filter((finding) => finding.startsWith("missing table"))).toEqual([]);
        });
        And("every database function the code calls shall exist, taking the arguments the code passes", () => {
          const access = discoverDataAccess();
          expect(Object.keys(access.functions).sort()).toEqual(["realtime_claim_live_publish", "realtime_watch"]);
          expect(accessFindings(access, catalog)).toEqual([]);
          // And the check would catch a call the migrations do not answer.
          const wrong = dataAccessIn("probe.ts", 'db.rpc("realtime_watch", { p_topic: "t", p_viewer: "v" }); db.rpc("realtime_forget");');
          expect(accessFindings(wrong, catalog)).toEqual([
            "missing function: realtime_forget (called in probe.ts) is created by no migration",
            "wrong argument: realtime_watch has no argument p_viewer (called in probe.ts)"
          ]);
        });
      });
    }
  );
});
