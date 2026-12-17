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
//   POST   /rest/v1/rpc/<fn>       -> 200 []        recorded as an rpc call
//   *      /auth/v1/*              -> 200 {}        (no sessions here; sign-in is the reader's own)
//   POST   /realtime/v1/api/broadcast -> 202        accepted, not recorded
//   POST   /realtime/v1/api/broadcast/<topic>/events/<event> -> 202  the same, as supabase-js's httpSend() posts it
//   WS     /realtime/v1/websocket  -> a Phoenix socket that replies ok to every push (joins, heartbeats)
//                                     and never sends anything unasked; not recorded
//   GET    /_harness/writes        -> the log, oldest first
//   POST   /_harness/reset         -> clears the log, what is kept and what is seeded
//   POST   /_harness/seed          -> {"<table>": [rows]}: rows a journey's reads see (below); not a write
//
// The stub keeps the rows written to the tables in KEPT until the next reset, and answers reads of
// them with those rows (filtered by `col=eq.value` and the like, upserted by `on_conflict` or the
// table's key): a lecturer's content lock is read back by the student's browser in the same journey,
// a student's latest learning object by the online list and Tutors Live, and a saved whiteboard by
// the page that reopens it.
//
// It checks no key and no role: who may write is the reader's server's decision, and that is what
// the browser tests exercise. Row-level security is proved on a real Postgres instead
// (tests/security, PGlite). `pnpm db:up` runs the real thing locally.
//
// It is not a Realtime broker. Every database function answers an empty result, so Tutors Live's
// `realtime_watch` reads as failed and Live falls back to reading stored activity, as it does in
// production when the day's budget is spent; and the socket acknowledges joins and delivers nothing.
// Two live browsers seeing each other over Realtime need a Supabase project (docs/the-ports.md).
//
// Lifted from the mono-repo (tests/e2e-stack) and trimmed to what rung 8 uses. Upstream the stub can
// also relay broadcasts between sockets (`/_harness/relay`), inject faults and answer a Moodle web
// service; the ladder leaves the relay out on purpose, for the reason above, and the rest to rung 10.
import { createHash } from "node:crypto";
import { createServer } from "node:http";

const port = Number(process.argv[2] ?? process.env.PORT ?? 8090);
const BROADCAST = /^\/realtime\/v1\/api\/broadcast(\/[^/]+\/events\/[^/]+)?$/;
let writes = [];
let seq = 0;
/**
 * The tables whose rows are kept and read back: the reader's content locks (src/apps/reader/src/lib/lock-store.ts),
 * each student's latest learning object (presence and Tutors Live) and whiteboard scenes.
 */
const KEPT = new Set(["tutors_content_locks", "tutors-connect-latest", "whiteboard_scenes"]);
/** A kept table's key, for an upsert that names no `on_conflict` (supabase-js then relies on the primary key). */
const KEYS = { whiteboard_scenes: ["room_id"] };
let kept = new Map();
/** Tables seeded by the journey running now: read back like KEPT until the next reset. */
let seeded = new Set();
const isKept = (table) => KEPT.has(table) || seeded.has(table);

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
    seeded = new Set();
    return send(204);
  }
  if (url.pathname === "/_harness/seed" && req.method === "POST") {
    const seed = safeJson(await readBody(req))[0] ?? {};
    for (const [table, rows] of Object.entries(seed)) {
      if (!Array.isArray(rows)) return send(400, { message: `seed for ${table} is not a list of rows` });
      seeded.add(table);
      kept.set(table, [...(kept.get(table) ?? []), ...rows]);
    }
    return send(204);
  }

  const rest = /^\/rest\/v1\/(rpc\/)?([^/?]+)/.exec(url.pathname);
  if (rest) {
    const [, rpc, name] = rest;
    const body = await readBody(req);
    if (rpc) {
      writes.push({ seq: ++seq, kind: "rpc", method: req.method, table: name });
      return send(200, []);
    }
    if (isKept(name)) keep(req.method, name, url.searchParams, body);
    switch (req.method) {
      case "GET":
      case "HEAD": {
        const rows = isKept(name) ? matching(name, url.searchParams) : [];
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
  if (url.pathname.startsWith("/auth/v1/")) {
    await readBody(req);
    return send(200, {});
  }
  // Realtime over REST, as supabase-js's httpSend() posts it: accepted and dropped. Answering 404 put
  // "httpSend() requires Realtime server v2.97.0 or newer" in the console.
  if (BROADCAST.test(url.pathname) && req.method === "POST") {
    await readBody(req);
    return send(202);
  }
  if (url.pathname.startsWith("/storage/v1/")) return send(404, { message: "no storage in the harness" });
  return send(404, { message: "not found" });
});

/** One filter operator, by name; a switch rather than a lookup so a request's text cannot pick the function. */
function compare(op, x, y) {
  switch (op) {
    case "eq":
      return x === y;
    case "gt":
      return x > y;
    case "gte":
      return x >= y;
    case "lt":
      return x < y;
    case "lte":
      return x <= y;
    case "in":
      return y.replace(/^\(|\)$/g, "").split(",").map((v) => v.replace(/^"|"$/g, "")).includes(x);
    default:
      return false;
  }
}
/** PostgREST's `col=<op>.value` filters (eq, gt, gte, lt, lte, in; compared as strings, as ISO times are); every other parameter (select, order, limit, on_conflict) is not a filter. */
function filtersOf(params) {
  const out = [];
  for (const [key, value] of params) {
    const m = /^(eq|gte?|lte?|in)\.(.*)$/s.exec(value);
    if (m && !["select", "order", "limit", "offset", "on_conflict"].includes(key)) out.push([key, m[1], m[2]]);
  }
  return out;
}
function matches(row, filters) {
  return filters.every(([key, op, value]) => compare(op, String(row[key]), value));
}
/** The kept rows a read asks for: filtered, then `order=col.asc|desc` (first column only), then `limit`. */
function matching(table, params) {
  const filters = filtersOf(params);
  const rows = (kept.get(table) ?? []).filter((row) => matches(row, filters));
  const [column, direction] = (params.get("order") ?? "").split(",")[0].split(".");
  if (column) rows.sort((x, y) => String(x[column]).localeCompare(String(y[column])) * (direction === "desc" ? -1 : 1));
  const limit = Number(params.get("limit"));
  return limit > 0 ? rows.slice(0, limit) : rows;
}
/** Apply a write to a kept table: insert or upsert (by `on_conflict`), update, or delete the matching rows. */
function keep(method, table, params, body) {
  const rows = kept.get(table) ?? [];
  kept.set(table, rows);
  if (method === "POST") {
    const named = (params.get("on_conflict") ?? "").split(",").filter(Boolean);
    const conflict = named.length ? named : (KEYS[table] ?? []);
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

// Realtime. Tutors Live's Supabase client opens a websocket here. Refusing it made the client log
// "WebSocket connection ... failed" and retry on a backoff timer, so whether a page's console held that
// message depended on timing. So the stub accepts the socket and answers the Phoenix protocol (vsn 2.0.0:
// each text frame is [join_ref, ref, topic, event, payload]) with an ok reply to every push that carries
// a ref. It never sends anything unasked: no broadcast reaches anyone through it. Binary frames (user
// broadcasts, no ack requested) are read and dropped.
server.on("upgrade", (req, socket) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const key = req.headers["sec-websocket-key"];
  if (url.pathname !== "/realtime/v1/websocket" || typeof key !== "string") {
    socket.end("HTTP/1.1 404 Not Found\r\nconnection: close\r\n\r\n");
    return;
  }
  const accept = createHash("sha1").update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64");
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nupgrade: websocket\r\nconnection: Upgrade\r\nsec-websocket-accept: ${accept}\r\n\r\n`);
  socket.on("error", () => socket.destroy());
  let buffer = Buffer.alloc(0);
  socket.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    for (;;) {
      const frame = readFrame(buffer);
      if (!frame) return;
      buffer = buffer.subarray(frame.length);
      if (frame.opcode === 0x8) {
        socket.end(frameOf(0x8, Buffer.alloc(0)));
        return;
      }
      if (frame.opcode === 0x9) socket.write(frameOf(0xa, frame.payload));
      if (frame.opcode === 0x1) {
        const reply = phoenixReply(frame.payload.toString("utf8"));
        if (reply) socket.write(frameOf(0x1, Buffer.from(reply)));
      }
    }
  });
});

function phoenixReply(text) {
  let message;
  try {
    message = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!Array.isArray(message)) return undefined;
  const [joinRef, ref, topic, event] = message;
  if (ref === null || ref === undefined) return undefined;
  const response = event === "phx_join" ? { postgres_changes: [] } : {};
  return JSON.stringify([joinRef ?? null, ref, topic, "phx_reply", { status: "ok", response }]);
}

/** One client frame from the start of the buffer (clients always mask), or undefined until it is all there. */
function readFrame(buffer) {
  if (buffer.length < 2) return undefined;
  const opcode = buffer[0] & 0x0f;
  const masked = (buffer[1] & 0x80) !== 0;
  let length = buffer[1] & 0x7f;
  let offset = 2;
  if (length === 126) {
    if (buffer.length < 4) return undefined;
    length = buffer.readUInt16BE(2);
    offset = 4;
  } else if (length === 127) {
    if (buffer.length < 10) return undefined;
    length = Number(buffer.readBigUInt64BE(2));
    offset = 10;
  }
  const maskAt = offset;
  if (masked) offset += 4;
  if (buffer.length < offset + length) return undefined;
  const payload = Buffer.from(buffer.subarray(offset, offset + length));
  if (masked) for (let i = 0; i < payload.length; i++) payload[i] ^= buffer[maskAt + (i % 4)];
  return { opcode, payload, length: offset + length };
}

/** One unmasked, unfragmented server frame. */
function frameOf(opcode, payload) {
  const head = payload.length < 126 ? Buffer.from([0x80 | opcode, payload.length]) : payload.length < 65536 ? Buffer.from([0x80 | opcode, 126, 0, 0]) : Buffer.from([0x80 | opcode, 127, 0, 0, 0, 0, 0, 0, 0, 0]);
  if (payload.length >= 126 && payload.length < 65536) head.writeUInt16BE(payload.length, 2);
  if (payload.length >= 65536) head.writeBigUInt64BE(BigInt(payload.length), 2);
  return Buffer.concat([head, payload]);
}

server.listen(port, () => console.log(JSON.stringify({ level: "info", message: "persistence stub listening", port })));
