// Persistence stub: a Supabase-REST-shaped server that answers every query
// with nothing and records every write, so a test can see exactly what the
// reader tried to persist.
//
//   node tests/e2e-stack/fixtures/persistence/stub.mjs [port]
//
//   GET    /rest/v1/<table>        -> []            (reads see an empty table; a kept table, below, its rows)
//   POST   /rest/v1/<table>        -> 201 [body]    recorded as a write
//   PATCH  /rest/v1/<table>        -> 200 []        recorded as a write
//   DELETE /rest/v1/<table>        -> 204           recorded as a write
//   GET    /_harness/writes        -> the log, oldest first
//   POST   /_harness/reset         -> clears the log and what is kept
//
// The stub keeps the rows written to the tables in KEPT until the next reset, and answers reads of
// them with those rows (filtered by `col=eq.value`, upserted by `on_conflict`): a lecturer's content
// lock is read back by the student's browser in the same journey.
//
// It checks no key and no role: who may write is the reader's server's decision, and that is what
// the browser tests exercise. Row-level security is proved on a real Postgres instead
// (tests/security, PGlite). `pnpm db:up` runs the real thing locally.
//
// Lifted from the mono-repo (tests/e2e-stack) and trimmed to what rung 7 uses. Upstream the stub
// also answers database functions, Supabase Realtime over REST and a websocket, seeded tables,
// injected faults and a Moodle web service, for journeys that arrive at rungs 8 and 10.
import { createServer } from "node:http";

const port = Number(process.argv[2] ?? process.env.PORT ?? 8090);
let writes = [];
let seq = 0;
/** The tables whose rows are kept and read back: the reader's content locks (src/apps/reader/src/lib/lock-store.ts). */
const KEPT = new Set(["tutors_content_locks"]);
let kept = new Map();

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
  "access-control-expose-headers": "*",
  "cache-control": "no-store"
};

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

const server = createServer(async (req, res) => {
  res.sendDate = false;
  const url = new URL(req.url ?? "/", "http://localhost");
  const send = (status, body, extra = {}) => {
    const text = body === undefined ? "" : typeof body === "string" ? body : JSON.stringify(body);
    res.writeHead(status, { ...cors, ...extra, ...(text ? { "content-type": "application/json" } : {}) });
    res.end(text);
  };

  if (req.method === "OPTIONS") return send(204);
  if (url.pathname === "/healthz") return send(200, { status: "ok" });
  if (url.pathname === "/_harness/writes") return send(200, writes);
  if (url.pathname === "/_harness/reset" && req.method === "POST") {
    writes = [];
    kept = new Map();
    return send(204);
  }

  const rest = /^\/rest\/v1\/([^/?]+)$/.exec(url.pathname);
  if (rest) {
    const [, name] = rest;
    const body = await readBody(req);
    if (KEPT.has(name)) keep(req.method, name, url.searchParams, body);
    switch (req.method) {
      case "GET":
      case "HEAD": {
        const rows = KEPT.has(name) ? matching(name, url.searchParams) : [];
        return send(200, rows, { "content-range": rows.length ? `0-${rows.length - 1}/${rows.length}` : "*/0" });
      }
      case "POST": {
        writes.push({ seq: ++seq, kind: "write", method: "POST", table: name, rows: rowCount(body) });
        return send(201, body ? safeJson(body) : []);
      }
      case "PATCH":
      case "PUT":
        writes.push({ seq: ++seq, kind: "write", method: req.method, table: name, rows: rowCount(body) });
        return send(200, []);
      case "DELETE":
        writes.push({ seq: ++seq, kind: "write", method: "DELETE", table: name, rows: 0 });
        return send(204);
      default:
        return send(405);
    }
  }
  return send(404, { message: "not found" });
});

/** One filter operator, by name; a switch rather than a lookup so a request's text cannot pick the function. */
function compare(op, x, y) {
  switch (op) {
    case "eq":
      return x === y;
    case "in":
      return y.replace(/^\(|\)$/g, "").split(",").map((v) => v.replace(/^"|"$/g, "")).includes(x);
    default:
      return false;
  }
}
/** PostgREST's `col=<op>.value` filters (eq, in; compared as strings); every other parameter (select, on_conflict) is not a filter. */
function filtersOf(params) {
  const out = [];
  for (const [key, value] of params) {
    const m = /^(eq|in)\.(.*)$/s.exec(value);
    if (m && !["select", "order", "limit", "offset", "on_conflict"].includes(key)) out.push([key, m[1], m[2]]);
  }
  return out;
}
function matches(row, filters) {
  return filters.every(([key, op, value]) => compare(op, String(row[key]), value));
}
/** The kept rows a read asks for. */
function matching(table, params) {
  const filters = filtersOf(params);
  return (kept.get(table) ?? []).filter((row) => matches(row, filters));
}
/** Apply a write to a kept table: insert or upsert (by `on_conflict`), update, or delete the matching rows. */
function keep(method, table, params, body) {
  const rows = kept.get(table) ?? [];
  kept.set(table, rows);
  if (method === "POST") {
    const conflict = (params.get("on_conflict") ?? "").split(",").filter(Boolean);
    for (const row of safeJson(body)) {
      const at = conflict.length ? rows.findIndex((r) => conflict.every((c) => String(r[c]) === String(row[c]))) : -1;
      if (at >= 0) rows[at] = { ...rows[at], ...row };
      else rows.push(row);
    }
  } else if (method === "PATCH" || method === "PUT") {
    const [patch] = safeJson(body);
    const filters = filtersOf(params);
    for (let i = 0; i < rows.length; i++) if (matches(rows[i], filters)) rows[i] = { ...rows[i], ...patch };
  } else if (method === "DELETE") {
    const filters = filtersOf(params);
    kept.set(table, rows.filter((r) => !matches(r, filters)));
  }
}

function safeJson(text) {
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [];
  }
}
function rowCount(text) {
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed.length : 1;
  } catch {
    return 1;
  }
}

// A log line, as the reader's server writes.
// eslint-disable-next-line no-console
server.listen(port, () => console.log(JSON.stringify({ level: "info", message: "persistence stub listening", port })));
