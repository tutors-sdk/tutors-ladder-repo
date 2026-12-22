/**
 * `pnpm dev:signed-in`: the reader with an account, on this machine, with nothing to set up.
 *
 *     pnpm dev:signed-in            the dev server on http://localhost:5173, with the stand-in GitHub
 *     pnpm dev:signed-in --db       the same, keeping its data in the local database (`pnpm db:up` first)
 *     node tools/dev-signed-in.ts --built --port 4174
 *                                   the built server instead (the browser tests use this)
 *     node tools/dev-signed-in.ts --built --build-dir <folder>/build --port 4174
 *                                   a built server from somewhere else: the release's archive, unpacked
 *                                   (`pnpm release:verify` uses this)
 *
 * Signing in goes to the mono-repo's stand-in GitHub (tests/bdd/support/reader-oauth.mjs and the
 * server preload src/apps/reader/tests/e2e/oauth-preload.mjs), which knows two accounts: `student`
 * and `lecturer`. The course the reader opens (tests/fixtures/minimal-course) names `lecturer` as
 * its educator, so signing in as the lecturer shows Educator Control. In the dev server, the GitHub
 * sign-in page is a page of the reader's own (`/_stand-in/github/...`) where you pick the account;
 * the built server leaves github.com alone, and the browser tests answer for it.
 *
 * Data goes to the mono-repo's persistence stub (tests/e2e-stack/fixtures/persistence/stub.mjs),
 * which keeps locks in memory and checks no key, or, with `--db`, to the local Postgres behind a
 * real PostgREST, where the migrations' policies apply.
 *
 * Every secret here is a test value, labelled as one. The stand-in signs anyone in as anyone, so
 * this tool refuses to run with NODE_ENV=production, and the preload refuses without NODE_ENV=test.
 */
import { spawn, type ChildProcess } from "node:child_process";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const reader = path.join(root, "src", "apps", "reader");

if (process.env.NODE_ENV === "production") {
  console.error(
    "pnpm dev:signed-in will not run with NODE_ENV=production: its stand-in GitHub signs anybody in as anybody, so it is for this machine and the tests only."
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const option = (name: string) => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
};
const built = args.includes("--built");
const useDb = args.includes("--db");
const buildDir = path.resolve(option("--build-dir") ?? path.join(reader, "build"));
const port = Number(option("--port") ?? (built ? 4174 : 5173));
const stubPort = Number(option("--stub-port") ?? port + 1000);

const { AUTH_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, githubCallback } = await import(pathToFileURL(path.join(root, "tests", "bdd", "support", "reader-oauth.mjs")).href);
const { localDatabaseEnv } = await import("./db.ts");

const children: ChildProcess[] = [];
const stop = () => {
  for (const child of children) child.kill();
};
process.on("exit", stop);
process.on("SIGINT", () => process.exit(0));
process.on("SIGTERM", () => process.exit(0));

const database = useDb
  ? localDatabaseEnv()
  : {
      PUBLIC_SUPABASE_URL: `http://localhost:${stubPort}`,
      // Test-only: the persistence stub checks no key. Two different strings, because the server refuses
      // to start its service client with the public key.
      PUBLIC_SUPABASE_ANON_KEY: "stand-in-public-key-for-the-persistence-stub",
      PRIVATE_SUPABASE_SERVICE_ROLE_KEY: "stand-in-service-key-for-the-persistence-stub"
    };

const env: NodeJS.ProcessEnv = {
  ...process.env,
  NODE_ENV: "test",
  PUBLIC_ANON_MODE: "FALSE",
  PRIVATE_AUTH_SECRET: AUTH_SECRET,
  PRIVATE_AUTH_GITHUB_ID: GITHUB_CLIENT_ID,
  PRIVATE_AUTH_GITHUB_SECRET: GITHUB_CLIENT_SECRET,
  // The course is served by the reader itself, so its educators are read from the same origin.
  PRIVATE_COURSE_HOSTS: `localhost:${port}`,
  ...database
};

if (!useDb) {
  const stub = spawn(process.execPath, [path.join(root, "tests", "e2e-stack", "fixtures", "persistence", "stub.mjs"), String(stubPort)], { stdio: "inherit" });
  children.push(stub);
}

const preload = pathToFileURL(path.join(reader, "tests", "e2e", "oauth-preload.mjs")).href;

if (built) {
  // The built server, in this process, so the stand-in GitHub patches the fetch it makes. adapter-node
  // takes the scheme of a request from a header a proxy sets, and assumes https without one; in
  // production a proxy terminates TLS and sets it (upstream's compose.yaml puts Caddy in front). Here
  // the server listens on plain http on this machine, so this front sets the header itself, replacing
  // whatever a client sent, and the origin checks (SvelteKit's and Better Auth's) see the origin the
  // browser is really on.
  Object.assign(process.env, env, { PROTOCOL_HEADER: "x-forwarded-proto" });
  await import(preload);
  const { createServer } = await import("node:http");
  const { handler } = (await import(pathToFileURL(path.join(buildDir, "handler.js")).href)) as {
    handler: (req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse, next?: () => void) => void;
  };
  createServer((req, res) => {
    req.headers["x-forwarded-proto"] = "http";
    handler(req, res, () => res.writeHead(404).end());
  }).listen(port, "localhost", () => console.log(`  The built reader, signed in for testing: http://localhost:${port}`));
} else {
  // The dev server runs in this process, so the stand-in GitHub patches the fetch it makes.
  Object.assign(process.env, env);
  await import(preload);
  const { createServer } = await import("vite");
  const server = await createServer({
    configFile: path.join(reader, "vite.config.ts"),
    root: reader,
    server: { port, strictPort: true },
    plugins: [standInGithubPage()]
  });
  await server.listen();
  server.printUrls();
  console.log(`\n  Signed in for development. Sign in with GitHub and pick "lecturer" (an educator of this course) or "student".`);
  console.log(`  Data: ${useDb ? "the local database (pnpm db:up)" : `the persistence stub on port ${stubPort} (in memory)`}.\n`);
}

/**
 * The stand-in GitHub's sign-in page, inside the dev server. Better Auth answers a sign-in with GitHub's
 * authorize URL for the browser to visit; this swaps it for `/_stand-in/github/login/oauth/authorize` on
 * the reader's own origin, which offers the two accounts and returns to the reader's callback with that
 * account's code, as GitHub would. The server side of the exchange is the preload's.
 */
function standInGithubPage() {
  const PAGE = "/_stand-in/github/login/oauth/authorize";
  return {
    name: "tutors-stand-in-github",
    configureServer(server: { middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void } }) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        if (req.method === "GET" && url.pathname === PAGE) {
          const authorize = `https://github.com/login/oauth/authorize${url.search}`;
          const choice = (login: string) => `<li><a href="${githubCallback(authorize, login).href}">${login}</a></li>`;
          res.setHeader("content-type", "text/html; charset=utf-8");
          res.end(
            `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Stand-in GitHub</title></head><body style="font-family: system-ui; max-width: 36rem; margin: 4rem auto; line-height: 1.5">` +
              `<h1>Stand-in GitHub</h1><p>This is not GitHub. <code>pnpm dev:signed-in</code> signs you in as one of two test accounts. Choose one:</p>` +
              `<ul>${choice("lecturer")}${choice("student")}</ul></body></html>`
          );
          return;
        }
        if (req.method === "POST" && url.pathname === "/api/auth/sign-in/social") {
          const chunks: Buffer[] = [];
          const write = res.write.bind(res);
          const end = res.end.bind(res);
          const writeHead = res.writeHead.bind(res);
          // The body changes length, so the length SvelteKit worked out for it no longer holds.
          res.writeHead = (status: number, ...rest: unknown[]) => {
            res.removeHeader("content-length");
            for (const headers of rest) {
              if (headers && typeof headers === "object" && !Array.isArray(headers)) {
                for (const name of Object.keys(headers)) if (name.toLowerCase() === "content-length") delete (headers as Record<string, unknown>)[name];
              }
            }
            return writeHead(status, ...rest);
          };
          res.write = (chunk: unknown) => {
            if (chunk) chunks.push(Buffer.from(chunk as string));
            return true;
          };
          res.end = (chunk?: unknown) => {
            if (chunk) chunks.push(Buffer.from(chunk as string));
            const body = Buffer.concat(chunks).toString("utf8").replaceAll("https://github.com/login/oauth/authorize", PAGE);
            write(body);
            return end();
          };
        }
        next();
      });
    }
  };
}
