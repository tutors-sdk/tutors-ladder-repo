/**
 * The data tier, run for real. Every migration in operate/supabase/migrations is applied, in name order,
 * to a real Postgres (PGlite, in process, so it runs with the unit tests and needs no Docker) that starts
 * as a fresh Supabase project does:
 *
 *   tests/data/schema/supabase-baseline.sql   what Supabase provides that the migrations take for granted
 *                                             (the anon, authenticated and service_role roles, the auth
 *                                             schema, pgcrypto, the default grants). It is also the
 *                                             inventory of what the schema needs from Supabase.
 *
 * Then the code's own use of the database is checked against the migrated catalogue: every table it names
 * in `.from()`, and from rung 8 every database function it calls with `.rpc()`, with the names of the
 * arguments it passes.
 *
 * Lifted from the mono-repo's scripts/checks/data-schema.ts and trimmed. Upstream also loads the tables
 * production had before its first migration and rows in them, checks that each migration keeps those rows,
 * and keeps a list of known gaps. The ladder starts from an empty database, so a table or function the
 * code names and no migration creates is simply a finding.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import ts from "typescript";

/** Absolute path of the rung's root. */
export const REPO_ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)), "../../..");
export const MIGRATIONS_DIR = "operate/supabase/migrations";
export const SCHEMA_FIXTURES_DIR = "tests/data/schema";

export interface Migration {
  file: string;
  sql: string;
}

/** operate/supabase/migrations in the order the Supabase CLI applies them. */
export function repoMigrations(root: string = REPO_ROOT): Migration[] {
  const dir = join(root, MIGRATIONS_DIR);
  return readdirSync(dir)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => ({ file: `${MIGRATIONS_DIR}/${name}`, sql: readFileSync(join(dir, name), "utf8") }));
}

let booted: Promise<PGlite> | undefined;

/**
 * A database as a fresh Supabase project is before the first migration. Each call gets its own copy of
 * one booted database, since starting Postgres is the slow part.
 */
export async function baselineDatabase(root: string = REPO_ROOT): Promise<PGlite> {
  booted ??= (async () => {
    const db = await PGlite.create({ extensions: { pgcrypto } });
    await db.exec(readFileSync(join(root, SCHEMA_FIXTURES_DIR, "supabase-baseline.sql"), "utf8"));
    return db;
  })();
  return (await booted).clone() as Promise<PGlite>;
}

/** Apply migrations in order; the first that fails is reported by file. */
export async function applyMigrations(db: PGlite, migrations: Migration[]): Promise<void> {
  for (const migration of migrations) {
    try {
      await db.exec(migration.sql);
    } catch (cause) {
      throw new Error(`${migration.file}: ${(cause as Error).message}`, { cause });
    }
  }
}

/** A baseline database with every migration applied. */
export async function migratedDatabase(root: string = REPO_ROOT): Promise<PGlite> {
  const db = await baselineDatabase(root);
  await applyMigrations(db, repoMigrations(root));
  return db;
}

export interface Catalog {
  /** Public tables and their columns. */
  tables: Record<string, string[]>;
  /** Public functions and the names of their arguments. */
  functions: Record<string, string[]>;
}

export async function readCatalog(db: PGlite): Promise<Catalog> {
  const columns = await db.query<{ table_name: string; column_name: string }>(
    "select table_name, column_name from information_schema.columns where table_schema = 'public' order by table_name, ordinal_position"
  );
  const catalog: Catalog = { tables: {}, functions: {} };
  for (const { table_name, column_name } of columns.rows) (catalog.tables[table_name] ??= []).push(column_name);
  const functions = await db.query<{ proname: string; args: string[] | null }>(
    "select proname, proargnames as args from pg_proc where pronamespace = 'public'::regnamespace"
  );
  for (const { proname, args } of functions.rows) catalog.functions[proname] = args ?? [];
  return catalog;
}

export interface DataAccess {
  /** Tables named in `.from("…")`, with the files that name them. */
  tables: Record<string, string[]>;
  /** Functions called with `.rpc("…", { … })`, with the argument names passed and the files that call them. */
  functions: Record<string, { args: string[]; files: string[] }>;
}

/** `.from("…")` on these is not a table. */
const NOT_TABLES = new Set(["Array", "Buffer", "Uint8Array"]);

/** The tables one source file uses. */
export function dataAccessIn(file: string, text: string, into: DataAccess = { tables: {}, functions: {} }): DataAccess {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) {
      const name = node.arguments[0].text;
      const callee = node.expression;
      const receiver = ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression) ? callee.expression.text : "";
      if (ts.isPropertyAccessExpression(callee) && callee.name.text === "from" && !NOT_TABLES.has(receiver)) {
        (into.tables[name] ??= []).includes(file) || into.tables[name].push(file);
      }
      if (ts.isPropertyAccessExpression(callee) && callee.name.text === "rpc") {
        const call = (into.functions[name] ??= { args: [], files: [] });
        call.files.includes(file) || call.files.push(file);
        const args = node.arguments[1];
        if (args && ts.isObjectLiteralExpression(args)) {
          for (const property of args.properties) {
            if (property.name && (ts.isIdentifier(property.name) || ts.isStringLiteralLike(property.name)) && !call.args.includes(property.name.text)) call.args.push(property.name.text);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return into;
}

const SOURCE = /\.(ts|svelte)$/;
const NOT_PRODUCT = /(^|\/)(node_modules|dist|build|\.svelte-kit|tests?|__tests__|e2e)(\/|$)|\.(test|spec)\.ts$/;
const SKIP = new Set(["node_modules", ".svelte-kit", "build", "dist", "static"]);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith(".")) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (SOURCE.test(name)) out.push(full);
  }
  return out;
}

/** Every product source file's use of the database. Svelte files are read for their script. */
export function discoverDataAccess(root: string = REPO_ROOT): DataAccess {
  const access: DataAccess = { tables: {}, functions: {} };
  for (const path of walk(join(root, "src"))) {
    const file = relative(root, path).split(sep).join("/");
    if (NOT_PRODUCT.test(file)) continue;
    let text = readFileSync(path, "utf8");
    if (file.endsWith(".svelte")) text = [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)].map((m) => m[1]).join("\n");
    if (!/\.(from|rpc)\(/.test(text)) continue;
    dataAccessIn(file, text, access);
  }
  return access;
}

/** What the code uses that the migrated schema lacks. */
export function accessFindings(access: DataAccess, catalog: Catalog): string[] {
  const findings: string[] = [];
  for (const [table, files] of Object.entries(access.tables)) {
    if (!catalog.tables[table]) findings.push(`missing table: ${table} (used in ${files.join(", ")}) is created by no migration`);
  }
  for (const [fn, { args, files }] of Object.entries(access.functions)) {
    const declared = catalog.functions[fn];
    if (!declared) {
      findings.push(`missing function: ${fn} (called in ${files.join(", ")}) is created by no migration`);
      continue;
    }
    for (const arg of args) if (!declared.includes(arg)) findings.push(`wrong argument: ${fn} has no argument ${arg} (called in ${files.join(", ")})`);
  }
  return findings.sort();
}
