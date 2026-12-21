/**
 * `pnpm db:up` and `pnpm db:down`: a local Postgres behind a real PostgREST, shaped like a Supabase
 * project, in Docker. Optional: nothing else needs it. `pnpm check` proves the migrations on PGlite,
 * in process, and `pnpm dev:signed-in` uses the in-memory persistence stub unless asked for `--db`.
 *
 *     pnpm db:up                     start it (http://localhost:54421), with every migration applied
 *     pnpm dev:signed-in --db        the signed-in reader, keeping its data there
 *     pnpm db:down                   stop it and throw its data away
 *
 * The stack is operate/supabase/compose.yaml: Postgres, PostgREST and a gateway that serves PostgREST
 * at /rest/v1, the path supabase-js asks. Its keys are minted here from a secret labelled as a test
 * secret (tools/supabase-keys.ts); they open nothing but this stack.
 */
import { spawnSync } from "node:child_process";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { LOCAL_JWT_SECRET, mintKey } from "./supabase-keys.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const compose = path.join(here, "..", "operate", "supabase", "compose.yaml");
export const LOCAL_DB_URL = "http://localhost:54421";

/** What the reader needs to use the local stack. */
export function localDatabaseEnv(): Record<string, string> {
  return {
    PUBLIC_SUPABASE_URL: LOCAL_DB_URL,
    PUBLIC_SUPABASE_ANON_KEY: mintKey("anon", LOCAL_JWT_SECRET),
    PRIVATE_SUPABASE_SERVICE_ROLE_KEY: mintKey("service_role", LOCAL_JWT_SECRET)
  };
}

function docker(...args: string[]): number {
  return spawnSync("docker", args, { stdio: "inherit" }).status ?? 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const command = process.argv[2];
  if (spawnSync("docker", ["info"], { stdio: "ignore" }).status !== 0) {
    console.error("Docker is not running. `pnpm db:up` is optional: `pnpm dev`, `pnpm dev:signed-in` and `pnpm check` need no database.");
    process.exit(1);
  }
  if (command === "up") {
    const status = docker("compose", "-f", compose, "up", "-d", "--wait");
    if (status === 0) console.log(`\nThe local database is up at ${LOCAL_DB_URL}, with every migration applied. Run \`pnpm dev:signed-in --db\` to use it.`);
    process.exit(status);
  } else if (command === "down") {
    process.exit(docker("compose", "-f", compose, "down", "--volumes"));
  } else {
    console.error("usage: node tools/db.ts up|down");
    process.exit(2);
  }
}
