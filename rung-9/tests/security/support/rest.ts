/**
 * A small PostgREST over PGlite: the database the reader's server talks to in the security tests.
 *
 * The reader's server writes through supabase-js with the service key, and the browser reads with the
 * public key. Each key is a JWT naming a Postgres role (`service_role`, `anon`), and PostgREST runs every
 * request as that role, which is what makes row-level security apply. This does the same for the few
 * request shapes the reader sends (select with `eq` filters, insert and upsert, update, delete), so a test
 * goes route -> store -> supabase-js -> HTTP -> the role -> the policies, with nothing faked in between.
 * From rung 8 it also calls a database function (`/rest/v1/rpc/<name>`, named arguments, as the caller's
 * role) and records what the reader's server publishes to Realtime over REST, which it delivers nowhere.
 * It is test code, not a substitute for PostgREST: `pnpm db:up` runs the real one.
 *
 * Every table and column name is checked against the catalogue before it reaches SQL; values are always
 * parameters.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import { LOCAL_JWT_SECRET } from "../../../tools/supabase-keys.ts";

function verify(token: string, secret: string): Record<string, unknown> | null {
  const [header, payload, signature] = token.split(".");
  if (!header || !payload || !signature) return null;
  const expected = createHmac("sha256", secret).update(`${header}.${payload}`).digest();
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const head = JSON.parse(Buffer.from(header, "base64url").toString("utf8"));
    if (head.alg !== "HS256") return null;
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

const ROLES = new Set(["anon", "authenticated", "service_role"]);

interface Table {
  columns: Set<string>;
  primaryKey: string[];
}

async function catalogue(db: PGlite): Promise<Map<string, Table>> {
  const tables = new Map<string, Table>();
  const columns = await db.query<{ table_name: string; column_name: string }>(
    "select table_name, column_name from information_schema.columns where table_schema = 'public'"
  );
  for (const { table_name, column_name } of columns.rows) {
    if (!tables.has(table_name)) tables.set(table_name, { columns: new Set(), primaryKey: [] });
    tables.get(table_name)!.columns.add(column_name);
  }
  const keys = await db.query<{ table_name: string; column_name: string }>(
    `select tc.table_name, kcu.column_name from information_schema.table_constraints tc
     join information_schema.key_column_usage kcu on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
     where tc.table_schema = 'public' and tc.constraint_type = 'PRIMARY KEY' order by kcu.ordinal_position`
  );
  for (const { table_name, column_name } of keys.rows) tables.get(table_name)?.primaryKey.push(column_name);
  return tables;
}

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;

class RestError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

export interface RestServer {
  url: string;
  server: Server;
  /** Rung 8: what was published to Realtime over REST (`httpSend`), in order. Nothing is delivered: there is no broker. */
  broadcasts: { topic: string; event: string; payload: unknown }[];
  close(): Promise<void>;
}

/** Serve `db` at http://127.0.0.1:<port>/rest/v1, as Supabase does. */
export async function startRest(db: PGlite, secret = LOCAL_JWT_SECRET): Promise<RestServer> {
  const tables = await catalogue(db);
  const broadcasts: RestServer["broadcasts"] = [];

  function table(name: string): Table {
    const found = tables.get(name);
    if (!found) throw new RestError(404, "42P01", `relation "public.${name}" does not exist`);
    return found;
  }
  function column(t: Table, name: string): string {
    if (!t.columns.has(name)) throw new RestError(400, "42703", `column "${name}" does not exist`);
    return quote(name);
  }
  /** `col=eq.value` filters; select, on_conflict, columns and the like are not filters. */
  function where(t: Table, params: URLSearchParams, values: unknown[]): string {
    const clauses: string[] = [];
    for (const [key, value] of params) {
      if (["select", "on_conflict", "columns", "order", "limit", "offset"].includes(key)) continue;
      const match = /^eq\.(.*)$/s.exec(value);
      if (!match) throw new RestError(400, "PGRST100", `unsupported filter ${key}=${value}`);
      values.push(match[1]);
      clauses.push(`${column(t, key)}::text = $${values.length}`);
    }
    return clauses.length ? ` where ${clauses.join(" and ")}` : "";
  }

  async function run(role: string, claims: Record<string, unknown>, work: (tx: Transaction) => Promise<unknown>): Promise<unknown> {
    return db.transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
      return work(tx);
    });
  }

  const server = createServer(async (req, res) => {
    const send = (status: number, body?: unknown) => {
      res.writeHead(status, body === undefined ? {} : { "content-type": "application/json" });
      res.end(body === undefined ? "" : JSON.stringify(body));
    };
    let role = "";
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "") || String(req.headers.apikey ?? "");
      const claims = verify(token, secret);
      if (!claims) throw new RestError(401, "PGRST301", "JWT could not be verified");
      role = String(claims.role ?? "");
      if (!ROLES.has(role)) throw new RestError(401, "PGRST301", "JWT names no known role");

      // Rung 8: Realtime's REST broadcast, as `httpSend` posts it. Recorded, not delivered.
      const broadcast = /^\/realtime\/v1\/api\/broadcast\/([^/]+)\/events\/([^/]+)$/.exec(url.pathname);
      if (broadcast && req.method === "POST") {
        broadcasts.push({ topic: decodeURIComponent(broadcast[1]!), event: decodeURIComponent(broadcast[2]!), payload: JSON.parse((await readBody(req)) || "null") });
        return send(202);
      }
      // Rung 8: a database function, called as PostgREST calls one: named arguments, as the caller's role.
      const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname);
      if (rpc && req.method === "POST") {
        const args = JSON.parse((await readBody(req)) || "{}") as Record<string, unknown>;
        const names = Object.keys(args);
        if (names.some((n) => !/^[a-z_]+$/.test(n))) throw new RestError(400, "PGRST100", "bad argument name");
        const sql = `select public.${quote(rpc[1]!)}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")}) as result`;
        const result = (await run(role, claims, (tx) => tx.query(sql, names.map((n) => args[n])))) as { rows: { result: unknown }[] };
        return send(200, result.rows[0]?.result ?? null);
      }
      const path = /^\/rest\/v1\/([^/]+)$/.exec(url.pathname);
      if (!path) throw new RestError(404, "PGRST125", "not found");
      const t = table(decodeURIComponent(path[1]!));
      const name = quote(decodeURIComponent(path[1]!));
      const body = await readBody(req);
      const values: unknown[] = [];

      if (req.method === "GET" || req.method === "HEAD") {
        const select = url.searchParams.get("select") ?? "*";
        const columns = select === "*" ? "*" : select.split(",").map((c) => column(t, c.trim())).join(", ");
        const sql = `select ${columns} from public.${name}${where(t, url.searchParams, values)}`;
        const result = (await run(role, claims, (tx) => tx.query(sql, values))) as { rows: unknown[] };
        return send(200, result.rows);
      }

      if (req.method === "POST") {
        const parsed = JSON.parse(body || "[]");
        const rows: Record<string, unknown>[] = Array.isArray(parsed) ? parsed : [parsed];
        const prefer = String(req.headers.prefer ?? "");
        const merge = /resolution=merge-duplicates/.test(prefer);
        const conflict = (url.searchParams.get("on_conflict") ?? "").split(",").filter(Boolean);
        const target = conflict.length ? conflict : t.primaryKey;
        await run(role, claims, async (tx) => {
          for (const row of rows) {
            const keys = Object.keys(row);
            const cols = keys.map((k) => column(t, k));
            const params = keys.map((k) => {
              const v = row[k];
              return v !== null && typeof v === "object" ? JSON.stringify(v) : v;
            });
            let sql = `insert into public.${name} (${cols.join(", ")}) values (${params.map((_, i) => `$${i + 1}`).join(", ")})`;
            if (merge) {
              const updates = keys.filter((k) => !target.includes(k)).map((k) => `${column(t, k)} = excluded.${column(t, k)}`);
              sql += ` on conflict (${target.map((c) => column(t, c)).join(", ")}) ${updates.length ? `do update set ${updates.join(", ")}` : "do nothing"}`;
            }
            await tx.query(sql, params);
          }
        });
        return send(201);
      }

      if (req.method === "PATCH") {
        const change = JSON.parse(body || "{}") as Record<string, unknown>;
        const sets = Object.keys(change).map((k) => {
          const v = change[k];
          values.push(v !== null && typeof v === "object" ? JSON.stringify(v) : v);
          return `${column(t, k)} = $${values.length}`;
        });
        if (!sets.length) throw new RestError(400, "PGRST102", "empty update");
        const sql = `update public.${name} set ${sets.join(", ")}${where(t, url.searchParams, values)}`;
        await run(role, claims, (tx) => tx.query(sql, values));
        return send(204);
      }

      if (req.method === "DELETE") {
        const sql = `delete from public.${name}${where(t, url.searchParams, values)}`;
        await run(role, claims, (tx) => tx.query(sql, values));
        return send(204);
      }
      throw new RestError(405, "PGRST117", "method not allowed");
    } catch (cause) {
      if (cause instanceof RestError) return send(cause.status, { code: cause.code, message: cause.message });
      const error = cause as { code?: string; message?: string };
      // As PostgREST answers: a privilege or policy refusal is 401 for anon and 403 for anyone else.
      if (error.code === "42501") return send(role === "anon" ? 401 : 403, { code: error.code, message: error.message });
      if (error.code === "23505") return send(409, { code: error.code, message: error.message });
      return send(400, { code: error.code ?? "PGRST000", message: error.message ?? String(cause) });
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    server,
    broadcasts,
    close: () => new Promise((resolve) => server.close(() => resolve()))
  };
}
