/**
 * A migration must leave the previous release working, so going back is possible.
 *
 * The reader's database is changed only by the files in `operate/supabase/migrations/`, applied in
 * name order. A database that a release has migrated has run every one of its files, and runs only
 * the new ones at the next release. Two rules follow, and `release:check` keeps both against the
 * last release's record (contract.ts):
 *
 *   1. **Released migrations are never edited, renamed or removed.** A database that already ran
 *      the old text will never run the new one, so the edit would reach only fresh databases, and
 *      two databases of one release would differ. Add a new migration instead.
 *   2. **A new migration that removes or narrows something is a major release.** While the new
 *      release is rolled out, and if it is rolled back, the previous release runs on the migrated
 *      database. A dropped or renamed table or column, a changed type, or a new NOT NULL without a
 *      default breaks it. Adding a table, a column with a default, an index or a policy does not.
 *
 * `release:record` keeps each migration's name and SHA-256 for rule 1. Rule 2 reads the SQL of the
 * migrations the record does not have.
 *
 * The statement scan is lifted from the mono-repo's `tools/scripts/checks/migrations.ts`
 * (`splitStatements`, `readStatement` and the ALTER TABLE actions) and trimmed: no claims file, no
 * `contract-for` header, no DO blocks and no file-name layout rules. The mono-repo also applies
 * both releases' migrations to a throwaway Postgres in its release harness and compares the
 * catalogues; the ladder does not, so this is a rule about text, not a proof that the previous
 * release runs (docs/the-release.md says what that leaves out).
 */
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

export const MIGRATIONS_DIR = path.join("operate", "supabase", "migrations");

/** Each migration file's name and the SHA-256 of its bytes, in the order they are applied. */
export function migrationHashes(root: string): Record<string, string> {
  const dir = path.join(root, MIGRATIONS_DIR);
  if (!fs.existsSync(dir)) return {};
  return Object.fromEntries(
    fs
      .readdirSync(dir)
      .filter((name) => name.endsWith(".sql"))
      .sort()
      .map((name) => [name, createHash("sha256").update(fs.readFileSync(path.join(dir, name))).digest("hex")])
  );
}

/* ---------------- reading SQL: lifted from the mono-repo ---------------- */

export interface Statement {
  text: string;
  line: number;
}

/**
 * Split SQL into statements with comments removed and the insides of string literals and
 * dollar-quoted bodies blanked, so a `;` or a `DROP` inside one is not read as SQL. Quoted
 * identifiers are kept.
 */
export function splitStatements(sql: string): Statement[] {
  const out: Statement[] = [];
  let current = "";
  let startLine = 1;
  let line = 1;
  let i = 0;
  const flush = () => {
    const text = current.replace(/\s+/g, " ").trim();
    if (text) out.push({ text, line: startLine });
    current = "";
  };
  const push = (chunk: string) => {
    if (!current.trim() && chunk.trim()) startLine = line;
    current += chunk;
  };
  while (i < sql.length) {
    const ch = sql[i]!;
    const two = sql.slice(i, i + 2);
    if (two === "--") {
      while (i < sql.length && sql[i] !== "\n") i++;
    } else if (two === "/*") {
      const end = sql.indexOf("*/", i + 2);
      const stop = end === -1 ? sql.length : end + 2;
      line += (sql.slice(i, stop).match(/\n/g) ?? []).length;
      i = stop;
      push(" ");
    } else if (ch === "'") {
      let j = i + 1;
      while (j < sql.length && !(sql[j] === "'" && sql[j + 1] !== "'")) j += sql[j] === "'" ? 2 : 1;
      line += (sql.slice(i, j + 1).match(/\n/g) ?? []).length;
      push("''");
      i = j + 1;
    } else if (ch === '"') {
      let j = i + 1;
      while (j < sql.length && sql[j] !== '"') j++;
      push(sql.slice(i, j + 1));
      i = j + 1;
    } else if (ch === "$") {
      const tag = /^\$[A-Za-z_]*\$/.exec(sql.slice(i));
      const end = tag ? sql.indexOf(tag[0], i + tag[0].length) : -1;
      if (tag && end !== -1) {
        const stop = end + tag[0].length;
        line += (sql.slice(i, stop).match(/\n/g) ?? []).length;
        push("$$ $$");
        i = stop;
      } else {
        push(ch);
        i++;
      }
    } else if (ch === ";") {
      flush();
      i++;
    } else {
      if (ch === "\n") line++;
      push(ch);
      i++;
    }
  }
  flush();
  return out;
}

const IDENT = String.raw`(?:"[^"]+"|[a-z_][a-z0-9_$]*)`;
const QUALIFIED = String.raw`(?:${IDENT}\.)?${IDENT}`;

/** `public."Foo"` -> `Foo`; unquoted names fold to lower case, as Postgres does. */
function name(raw: string): string {
  const last = raw.trim().replace(/^.*\.(?=(?:"[^"]+"|[^."]+)$)/, "");
  return last.startsWith('"') ? last.slice(1, -1) : last.toLowerCase();
}

/** Split on commas that are not inside parentheses. */
function topLevelCommas(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")") depth--;
    else if (text[i] === "," && depth === 0) {
      parts.push(text.slice(from, i));
      from = i + 1;
    }
  }
  parts.push(text.slice(from));
  return parts.map((p) => p.trim()).filter(Boolean);
}

function alterTableActions(text: string): string[] {
  const head = new RegExp(String.raw`^alter table (?:if exists )?(?:only )?(${QUALIFIED})\s+(.*)$`, "i").exec(text);
  if (!head) return [];
  const table = name(head[1]!);
  const found: string[] = [];
  for (const action of topLevelCommas(head[2]!)) {
    let m: RegExpExecArray | null;
    if ((m = new RegExp(String.raw`^drop (?:column )?(?:if exists )?(${IDENT})(?:\s|$)`, "i").exec(action)) && !/^drop (constraint|not null|default|identity|expression)\b/i.test(action)) {
      found.push(`drops column ${table}.${name(m[1]!)}`);
    } else if ((m = new RegExp(String.raw`^rename (?:column )?(${IDENT}) to (${IDENT})`, "i").exec(action)) && !/^rename constraint\b/i.test(action)) {
      found.push(`renames column ${table}.${name(m[1]!)} to ${name(m[2]!)}`);
    } else if ((m = new RegExp(String.raw`^rename to (${IDENT})`, "i").exec(action))) {
      found.push(`renames table ${table} to ${name(m[1]!)}`);
    } else if ((m = new RegExp(String.raw`^alter (?:column )?(${IDENT}) (?:set data )?type\b`, "i").exec(action))) {
      found.push(`changes the type of ${table}.${name(m[1]!)}`);
    } else if ((m = new RegExp(String.raw`^alter (?:column )?(${IDENT}) set not null\b`, "i").exec(action))) {
      found.push(`makes ${table}.${name(m[1]!)} NOT NULL`);
    } else if ((m = new RegExp(String.raw`^add (?:column )?(?:if not exists )?(${IDENT}) (.*)$`, "i").exec(action)) && !/^add (constraint|primary|foreign|unique|check|exclude)\b/i.test(action)) {
      const rest = m[2]!;
      if (/\bnot null\b/i.test(rest) && !/\bdefault\b/i.test(rest) && !/\b(serial|bigserial|smallserial|generated)\b/i.test(rest)) found.push(`adds ${table}.${name(m[1]!)} NOT NULL with no default`);
    }
  }
  return found;
}

/** What one statement removes or narrows that the previous release may still use; empty when nothing. */
export function readStatement(text: string): string[] {
  let m: RegExpExecArray | null;
  if (/^alter table\b/i.test(text)) return alterTableActions(text);
  if ((m = /^drop table (?:if exists )?(.*?)(?: cascade| restrict)?$/i.exec(text))) return topLevelCommas(m[1]!).map((t) => `drops table ${name(t)}`);
  if ((m = /^drop index (?:concurrently )?(?:if exists )?(.*?)(?: cascade| restrict)?$/i.exec(text))) return topLevelCommas(m[1]!).map((i) => `drops index ${name(i)}`);
  if ((m = new RegExp(String.raw`^drop policy (?:if exists )?(${IDENT}) on (${QUALIFIED})`, "i").exec(text))) return [`drops policy ${name(m[1]!)} on ${name(m[2]!)}`];
  if ((m = new RegExp(String.raw`^drop function (?:if exists )?(${QUALIFIED})`, "i").exec(text))) return [`drops function ${name(m[1]!)}`];
  if ((m = new RegExp(String.raw`^drop schema (?:if exists )?(${IDENT})`, "i").exec(text))) return [`drops schema ${name(m[1]!)}`];
  if ((m = new RegExp(String.raw`^truncate (?:table )?(?:only )?(${QUALIFIED})`, "i").exec(text))) return [`truncates ${name(m[1]!)}`];
  if ((m = new RegExp(String.raw`^drop (view|materialized view|type|trigger|sequence|domain) (?:if exists )?(${QUALIFIED})`, "i").exec(text))) return [`drops ${m[1]!.toLowerCase()} ${name(m[2]!)}`];
  return [];
}

/** Each destructive statement in one migration, as `<line>: <what it does>`. */
export function destructiveStatements(sql: string): string[] {
  return splitStatements(sql).flatMap((statement) => readStatement(statement.text).map((what) => `line ${statement.line} ${what}`));
}
