/**
 * The environment contract: the variables a deployment of each app sets.
 *
 * `src/platform/app-config/src/env-contract.js` lists every variable an app reads through
 * `$app/env`, and for each app that reads it whether a deployment needs it, and whether it is
 * public. A deployment of one release is configured for that release. Add a variable it needs, or
 * rename one, and the next release does not start properly on the same configuration; add one it
 * may leave unset, and nothing breaks. So the table joins the release contract (contract.ts):
 *
 *   a variable removed or renamed; a new variable an app needs;           major
 *   an optional variable now needed; a variable made public or private
 *   a new optional variable; a needed variable made optional;             minor
 *   an app that no longer reads a variable
 *
 * A variable "needed" is one the table marks `required`, or `signed-in` (needed unless the app
 * runs anonymously, PUBLIC_ANON_MODE=TRUE). Each app is judged on its own: a variable Live starts
 * to need is a major change even if the reader already needed it.
 *
 * The table is read as text, as stored.ts reads the theme service, so that a copy of the rung in a
 * temporary folder can be changed and compared; a test holds the reading equal to the table the
 * apps import.
 *
 * `environmentProblems` is the check `release:check` runs at every release: every variable in the
 * table has a line in `.env.example` (never a real `.env`), and code reads no variable through
 * `$app/env` that the table does not declare, nor a private one as public. Lifted from the
 * mono-repo's `tools/scripts/checks/env-contract.ts` (`readsIn`, `codeFindings`, `envFileNames`,
 * `envFileFindings`) and trimmed: the code is read as one, not app by app, so a variable Live reads
 * that the table declares only for the reader is not caught here; the Kubernetes overlays, the
 * Netlify build check and the service key's value arrive with deployment at rung 10.
 */
import * as fs from "node:fs";
import * as path from "node:path";

export const ENV_CONTRACT_FILE = path.join("src", "platform", "app-config", "src", "env-contract.js");
export const ENV_EXAMPLE = ".env.example";

/** One variable as the release contract records it. */
export interface Variable {
  public: boolean;
  /** For each app that reads it, `required`, `signed-in` or `optional`. */
  apps: Record<string, string>;
}

/** The variables, read from the table's text, sorted by name. */
export function environmentContract(root: string): Record<string, Variable> {
  const source = fs.readFileSync(path.join(root, ENV_CONTRACT_FILE), "utf8");
  const body = /export const ENV_CONTRACT\s*=\s*\{([\s\S]*?)\r?\n\};/.exec(source)?.[1];
  if (body === undefined) throw new Error(`${ENV_CONTRACT_FILE.split(path.sep).join("/")} is not one \`export const ENV_CONTRACT = { … };\` any more; tell environmentContract how to read it`);
  const out: Record<string, Variable> = {};
  for (const [, name, entry] of body.matchAll(/^\s*([A-Z][A-Z0-9_]*):\s*\{(.*)\},?\s*$/gm)) {
    const apps = /\bapps:\s*\{([^}]*)\}/.exec(entry!)?.[1] ?? "";
    const levels = Object.fromEntries([...apps.matchAll(/\b(\w+):\s*['"]([\w-]+)['"]/g)].map((match) => [match[1]!, match[2]!]).sort(([a], [b]) => (a! < b! ? -1 : 1)));
    out[name!] = { public: /\bpublic:\s*true\b/.test(entry!), apps: levels };
  }
  return Object.fromEntries(Object.keys(out).sort().map((name) => [name, out[name]!]));
}

const needed = (level: string) => level !== "optional";

/** What each difference between two environment contracts needs. */
export function environmentChanges(released: Record<string, Variable>, current: Record<string, Variable>): { bump: "major" | "minor"; what: string }[] {
  const changes: { bump: "major" | "minor"; what: string }[] = [];
  for (const [name, before] of Object.entries(released)) {
    const now = current[name];
    if (now === undefined) {
      changes.push({ bump: "major", what: `environment variable ${name} removed` });
      continue;
    }
    for (const app of [...new Set([...Object.keys(before.apps), ...Object.keys(now.apps)])].sort()) {
      const [was, is] = [before.apps[app], now.apps[app]];
      if (was === undefined) changes.push({ bump: needed(is!) ? "major" : "minor", what: `environment variable ${name} is now read by the ${app}, ${is}` });
      else if (is === undefined) changes.push({ bump: "minor", what: `environment variable ${name} is no longer read by the ${app}` });
      else if (needed(is) !== needed(was)) changes.push({ bump: needed(is) ? "major" : "minor", what: `environment variable ${name} is now ${is} for the ${app}, was ${was}` });
    }
    if (now.public !== before.public) changes.push({ bump: "major", what: `environment variable ${name} is now ${now.public ? "public" : "private"}` });
  }
  for (const [name, now] of Object.entries(current)) {
    if (name in released) continue;
    for (const [app, level] of Object.entries(now.apps)) changes.push({ bump: needed(level) ? "major" : "minor", what: `environment variable ${name} added, ${level} for the ${app}` });
  }
  return changes;
}

/* ---------------- the check at every release: lifted from env-contract.ts ---------------- */

const IMPORT = /import\s+(?:\*\s+as\s+(\w+)|\{([^}]*)\})\s+from\s+["']\$app\/env\/(private|public)["']/g;

/** One variable read through $app/env. */
export interface EnvRead {
  file: string;
  name: string;
  scope: "private" | "public";
}

/** The $app/env/private and $app/env/public reads in one source file. */
export function readsIn(file: string, text: string): EnvRead[] {
  const reads: EnvRead[] = [];
  for (const match of text.matchAll(IMPORT)) {
    const [, namespace, named, scope] = match as unknown as [string, string | undefined, string | undefined, "private" | "public"];
    if (namespace) {
      for (const use of text.matchAll(new RegExp(`\\b${namespace}\\.([A-Z][A-Z0-9_]*)\\b`, "g"))) reads.push({ file, name: use[1]!, scope });
    } else {
      for (const part of named!.split(",")) {
        const name = part.trim().split(/\s+as\s+/)[0]!.trim();
        if (/^[A-Z][A-Z0-9_]*$/.test(name)) reads.push({ file, name, scope });
      }
    }
  }
  return reads;
}

/** Every $app/env read in the source under `root`'s src/, tests and build output left out. */
export function codeReads(root: string): EnvRead[] {
  const reads: EnvRead[] = [];
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const relative = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!["node_modules", ".svelte-kit", "build", "static", "tests"].includes(entry.name)) visit(relative);
      } else if (/\.(ts|js|svelte)$/.test(entry.name) && !/\.test\.ts$/.test(entry.name)) {
        reads.push(...readsIn(relative.split(path.sep).join("/"), fs.readFileSync(path.join(root, relative), "utf8")));
      }
    }
  };
  visit("src");
  return reads;
}

/** Code and contract agree on which variables exist, and which are public. */
export function codeFindings(reads: EnvRead[], contract: Record<string, Variable>): string[] {
  const findings: string[] = [];
  for (const read of reads) {
    const declared = contract[read.name];
    if (!declared) findings.push(`${read.file} reads ${read.name}, which the environment contract does not declare: add it to src/platform/app-config/src/env-contract.js`);
    else if (read.scope === "public" && !declared.public) findings.push(`${read.file} reads ${read.name} from $app/env/public, but the contract declares it private`);
  }
  const read = new Set(reads.map((r) => r.name));
  for (const name of Object.keys(contract)) if (!read.has(name)) findings.push(`the environment contract declares ${name}, which no code reads: remove it`);
  return [...new Set(findings)];
}

/** The variable names an env file assigns (`NAME=`, commented-out lines excluded). */
export function envFileNames(text: string): Set<string> {
  return new Set([...text.matchAll(/^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/gm)].map((m) => m[1]!));
}

/** Every contract variable is written down where a person sets up an environment. */
export function envFileFindings(file: string, text: string | undefined, contract: Record<string, Variable>): string[] {
  if (text === undefined) return [`${file} is missing; it names every variable a deployment sets`];
  const names = envFileNames(text);
  return Object.keys(contract)
    .filter((name) => !names.has(name))
    .map((name) => `${file} has no ${name}= line`);
}

/** Every reason the environment contract, the code and `.env.example` disagree; empty when they agree. */
export function environmentProblems(root: string): string[] {
  const contract = environmentContract(root);
  const example = path.join(root, ENV_EXAMPLE);
  return [...codeFindings(codeReads(root), contract), ...envFileFindings(ENV_EXAMPLE, fs.existsSync(example) ? fs.readFileSync(example, "utf8") : undefined, contract)];
}
