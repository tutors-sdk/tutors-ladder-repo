/**
 * The reader's archive, served as a visitor would get it.
 *
 *     node tools/release/serve.ts <archive.zip | folder> [--port 4173]
 *
 * The reader is a folder of plain files. Whoever hosts it needs nothing but a file server that
 * answers an unknown path with `200.html`, the single-page app's shell, so that a deep link such
 * as `/lab/<course>/<lab>` opened cold reaches the router in the browser. This is that server, in
 * Node's standard library and nothing else, so that the browser tests can run against the
 * archive the release ships rather than against Vite's preview of a build of its own
 * (`TUTORS_E2E_ARTEFACT` in playwright.config.ts; `pnpm release:verify`).
 *
 * It is a test server: it binds to localhost, answers GET and HEAD, never writes, and never
 * answers from outside the folder it was given.
 */
import * as fs from "node:fs";
import * as http from "node:http";
import * as os from "node:os";
import * as path from "node:path";
import { unzip } from "./zip.ts";

/** The page a static host answers every unknown path with: adapter-static's `fallback`. */
export const FALLBACK = "200.html";

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".zip": "application/zip",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".yaml": "text/yaml; charset=utf-8",
  ".mp4": "video/mp4"
};

/**
 * Unpacks `archive` into a folder of its own under the system's temporary folder, replacing an
 * earlier unpacking of the same archive, and returns the archive's top folder.
 */
export function unpack(archive: string): string {
  const dir = path.join(os.tmpdir(), "tutors-release-served", path.basename(archive, ".zip"));
  fs.rmSync(dir, { recursive: true, force: true });
  for (const { name, data } of unzip(fs.readFileSync(archive))) {
    const target = path.resolve(dir, name);
    if (!target.startsWith(dir + path.sep)) throw new Error(`${name} would be unpacked outside ${dir}`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data);
  }
  const top = fs.readdirSync(dir, { withFileTypes: true });
  return top.length === 1 && top[0]!.isDirectory() ? path.join(dir, top[0]!.name) : dir;
}

/**
 * The file a static host answers `url` with from `root`: the file itself, a folder's index.html,
 * or the fallback page. Undefined for a path that would leave `root`.
 */
export function fileFor(root: string, url: string): string | undefined {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(url, "http://localhost").pathname);
  } catch {
    return undefined;
  }
  const candidate = path.join(root, path.normalize(pathname));
  if (candidate !== root && !candidate.startsWith(root + path.sep)) return undefined;
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  const index = path.join(candidate, "index.html");
  if (fs.existsSync(index)) return index;
  return path.join(root, FALLBACK);
}

/** Serves `root` on localhost at `port` until the process ends. */
export function serve(root: string, port: number): Promise<http.Server> {
  const server = http.createServer((request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { allow: "GET, HEAD" }).end();
      return;
    }
    const file = fileFor(root, request.url ?? "/");
    if (file === undefined || !fs.existsSync(file)) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found\n");
      return;
    }
    const body = fs.readFileSync(file);
    response.writeHead(200, { "content-type": CONTENT_TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream", "content-length": body.length });
    response.end(request.method === "HEAD" ? undefined : body);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "localhost", () => resolve(server));
  });
}

if (/[\\/]release[\\/]serve\.ts$/.test(process.argv[1] ?? "")) {
  const [given, flag, value] = process.argv.slice(2);
  if (given === undefined || (flag !== undefined && flag !== "--port")) {
    process.stderr.write("usage: node tools/release/serve.ts <archive.zip | folder> [--port 4173]\n");
    process.exitCode = 2;
  } else {
    const root = given.endsWith(".zip") ? unpack(path.resolve(given)) : path.resolve(given);
    const port = Number(value ?? 4173);
    await serve(root, port);
    process.stdout.write(`serving ${root} at http://localhost:${port}/\n`);
  }
}
