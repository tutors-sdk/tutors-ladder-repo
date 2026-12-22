/**
 * Opens the rung's own course, learn/, in the rung's own reader.
 *
 *   pnpm learn      # pnpm learn:build, then this; stop it with Ctrl+C
 *
 * The reader fetches a course from the host its address names, so the course needs a host. This serves
 * learn/json with the plain file server the static-reader tests use, starts the reader's dev server, and
 * opens /course/localhost:<port>. The reader runs in anonymous mode whatever .env says: no database, no sign-in.
 */
import { spawn } from "node:child_process";
import { join } from "node:path";
import { REPO_ROOT } from "../scripts/checks/lib/repo.ts";

const COURSE_PORT = 8180;
const READER = join(REPO_ROOT, "src/apps/reader");

const course = spawn(process.execPath, ["tests/fixtures/static-reader/serve.mjs", "learn/json", String(COURSE_PORT), "--cors"], { cwd: REPO_ROOT, stdio: "inherit" });
const reader = spawn(process.execPath, [join(READER, "node_modules/vite/bin/vite.js"), "dev", "--open", `/course/localhost:${COURSE_PORT}`], {
  cwd: READER,
  env: { ...process.env, PUBLIC_ANON_MODE: "TRUE" },
  stdio: "inherit"
});

// Whichever stops first takes the other with it.
course.on("exit", () => reader.kill());
reader.on("exit", (code) => {
  course.kill();
  process.exitCode = code ?? 0;
});
