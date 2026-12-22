/**
 * The boundaries, checked.
 *
 * A package split is only worth the trouble if the boundaries are real, and a boundary is
 * real when something fails. Five things fail here:
 *
 *   1. a package offering more than `reports/api-surface.md` records
 *   2. an import that reaches past a package's entry point
 *   3. an import of a package that is not in the importer's dependencies
 *   4. a declared dependency nothing imports
 *   5. a package with a version of its own, or one that is not private
 *
 * 3 and 4 are the pair that matters. Between them, `package.json` stops being a wish and
 * becomes a description — which is the only reason reading the dependency graph tells you
 * anything about the architecture.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { REPORT_FILE, reportText } from "../../tools/api-surface.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

interface Package {
  name: string;
  dir: string;
  manifest: { version?: string; private?: boolean; exports?: Record<string, unknown>; dependencies?: Record<string, string> };
  sources: string[];
}

/**
 * Every workspace package, found the way pnpm finds them: `pnpm-workspace.yaml` says `src/**`,
 * so any folder under `src/` with a `package.json` is a package, however deep it sits.
 */
function packages(): Package[] {
  return packageDirs(path.join(root, "src")).map((dir) => ({
    name: JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).name,
    dir: path.relative(root, dir),
    manifest: JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")),
    sources: sourceFilesUnder(dir)
  }));
}

function packageDirs(from: string): string[] {
  const here = fs.existsSync(path.join(from, "package.json")) ? [from] : [];
  const below = fs
    .readdirSync(from, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !GENERATED.test(entry.name))
    .flatMap((entry) => packageDirs(path.join(from, entry.name)));
  return [...here, ...below];
}

/**
 * Every source file a package is made of.
 *
 * `.svelte` joins `.ts` on this rung, because a component imports packages too and a gate
 * that cannot see inside one has a hole exactly where the new code is. `GENERATED` is the
 * other half of the same change: with a build step, not everything inside a package folder
 * is source any more.
 */
const GENERATED = /(^|[\\/])(node_modules|\.svelte-kit|build|static)([\\/]|$)/;

// Rung 9: the walk no longer enters a generated folder only to throw away what it found there. A
// recursive readdir went through every package's node_modules, and on Windows followed pnpm's links
// into the whole store; on a busy machine that took longer than the test's timeout.
function sourceFilesUnder(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return GENERATED.test(entry.name) ? [] : sourceFilesUnder(full);
    return entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".svelte")) ? [full] : [];
  });
}

/** Every `@tutors/…` specifier a file imports, as written. */
function tutorsImports(file: string): string[] {
  const source = fs.readFileSync(file, "utf8");
  return [...source.matchAll(/from\s+"(@tutors\/[^"]+)"/g)].map((match) => match[1]!);
}

/**
 * The package a specifier names. Rung 4 is the first rung to import package subpaths —
 * `@tutors/ui-components/structure/Composite.svelte` — and a dependency is declared on the
 * package, not on the file.
 */
function packageOf(specifier: string): string {
  return specifier.split("/").slice(0, 2).join("/");
}

const all = packages();

describe("every level-2 folder under src/ is a package", () => {
  it("found the workspace packages", () => {
    expect(all.map((pkg) => pkg.name).sort()).toEqual([
      "@tutors/a11y",
      "@tutors/app-config",
      "@tutors/cli",
      "@tutors/community",
      "@tutors/connect",
      "@tutors/course",
      "@tutors/data-api",
      "@tutors/gen",
      "@tutors/i18n",
      "@tutors/identity",
      "@tutors/identity-sveltekit",
      "@tutors/live",
      "@tutors/logger",
      "@tutors/model",
      "@tutors/privacy",
      "@tutors/quiz",
      "@tutors/rbac",
      "@tutors/reader",
      "@tutors/realtime",
      "@tutors/realtime-supabase",
      "@tutors/rules",
      "@tutors/runes",
      "@tutors/runtime",
      "@tutors/themes",
      "@tutors/types",
      "@tutors/ui-components",
      "@tutors/ui-navigators",
      "@tutors/ui-primitives"
    ]);
  });

  it("declares each package's public entry points", () => {
    for (const pkg of all) {
      expect(Object.keys(pkg.manifest.exports ?? {}).length, `${pkg.name} should declare exports`).toBeGreaterThan(0);
    }
  });
});

describe("nothing reaches past an entry point", () => {
  it("imports only declared package entry points", () => {
    const deep = all.flatMap((pkg) =>
      pkg.sources.flatMap((file) =>
        tutorsImports(file)
          .filter((specifier) => {
            const name = packageOf(specifier);
            const target = all.find((candidate) => candidate.name === name);
            if (!target || specifier === name) return false;
            const subpath = `./${specifier.slice(name.length + 1)}`;
            return !Object.keys(target.manifest.exports ?? {}).some((key) => {
              if (!key.includes("*")) return key === subpath;
              const [before, after = ""] = key.split("*");
              return subpath.startsWith(before!) && subpath.endsWith(after);
            });
          })
          .map((specifier) => `${path.relative(root, file)} → ${specifier}`)
      )
    );

    expect(deep, "every imported package subpath must be listed in its exports map").toEqual([]);
  });
});

describe("package.json describes the graph, rather than hoping", () => {
  it("declares every workspace package it imports", () => {
    const undeclared: string[] = [];
    for (const pkg of all) {
      const declared = new Set(Object.keys(pkg.manifest.dependencies ?? {}));
      for (const file of pkg.sources) {
        for (const specifier of tutorsImports(file)) {
          if (!declared.has(packageOf(specifier))) undeclared.push(`${pkg.name} imports ${specifier} (in ${path.relative(root, file)}) but does not depend on it`);
        }
      }
    }

    expect([...new Set(undeclared)]).toEqual([]);
  });

  it("imports every workspace package it declares", () => {
    const unused: string[] = [];
    for (const pkg of all) {
      const imported = new Set(pkg.sources.flatMap(tutorsImports).map(packageOf));
      for (const dependency of Object.keys(pkg.manifest.dependencies ?? {})) {
        if (dependency.startsWith("@tutors/") && !imported.has(dependency)) unused.push(`${pkg.name} depends on ${dependency} and never imports it`);
      }
    }

    expect(unused, "an unused dependency makes the graph say something untrue").toEqual([]);
  });

  it("uses the workspace protocol, so no version is ever stale", () => {
    for (const pkg of all) {
      for (const [name, range] of Object.entries(pkg.manifest.dependencies ?? {})) {
        if (name.startsWith("@tutors/")) expect(range, `${pkg.name} → ${name}`).toBe("workspace:*");
      }
    }
  });
});

describe("one workspace, one version", () => {
  // The packages are released together, as the rung, never one by one. A version of their own
  // would be a number nobody could act on, and two versions would sooner or later disagree.
  // The rung's version is the root's (docs/the-release.md); each package says 0.0.0.
  const rootManifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

  it("gives the root the only real version", () => {
    expect(rootManifest.version, "the root package.json carries the rung's version").toMatch(/^\d+\.\d+\.\d+$/);
    expect(rootManifest.version).not.toBe("0.0.0");
    for (const pkg of all) expect(pkg.manifest.version, `${pkg.name} should be at 0.0.0; the rung's version is the root's`).toBe("0.0.0");
  });

  it("keeps every package private, the root too, so nothing can be published by accident", () => {
    expect(rootManifest.private).toBe(true);
    expect(all.filter((pkg) => pkg.manifest.private !== true).map((pkg) => pkg.name)).toEqual([]);
  });
});

describe("the api surface report", () => {
  // `reportText()` builds a TypeScript program per entry point, some thirty on rung 8. That takes
  // ten seconds or so on a quiet machine and several times that while the rest of the suite runs
  // beside it, so this one test is given far longer than vitest's five-second default. Rung 9 measures
  // coverage, and V8's coverage slowed the TypeScript compiler tenfold (eighteen minutes on a busy
  // machine), so this file runs outside the coverage run (`pnpm test:packages`); it covers no
  // product code. It has 300 seconds, which a busy machine needed even so.
  it("is what the packages currently offer", () => {
    expect(fs.readFileSync(REPORT_FILE, "utf8"), "reports/api-surface.md is out of date — run `pnpm generate:api-surface` and read the diff").toBe(reportText());
  }, 300_000);
});

describe("the reader can run in a browser", () => {
  /**
   * Rung 4's new claim, and the measurement the dependency-cruiser rule is built on.
   *
   * `node:fs` does not exist in a browser, so a package the reader imports may not use one.
   * The reader reaches the format only through the browser-safe course and UI packages.
   * None of those packages may import a Node builtin.
   *
   * The sibling packages are checked too, and they *do* use `node:fs`. That is the half of
   * the test that makes the other half mean something — the claim is about a boundary, so
   * both sides of it have to be stated.
   */
  // Rung 7 adds a server to the reader, but no package the browser loads reads a folder: the server
  // half (`@tutors/identity-sveltekit`, the reader's lib/server) speaks HTTP, and the logger finds
  // Node's request context only when it is running in Node (logger/src/context.ts).
  const browserSafe = ["@tutors/types", "@tutors/model", "@tutors/runes", "@tutors/i18n", "@tutors/course", "@tutors/a11y", "@tutors/themes", "@tutors/ui-primitives", "@tutors/ui-navigators", "@tutors/ui-components", "@tutors/rbac", "@tutors/identity", "@tutors/logger", "@tutors/runtime", "@tutors/privacy", "@tutors/data-api", "@tutors/community", "@tutors/connect", "@tutors/identity-sveltekit", "@tutors/app-config", "@tutors/reader", "@tutors/quiz", "@tutors/realtime", "@tutors/realtime-supabase", "@tutors/live"];

  const nodeImports = (pkg: Package) =>
    pkg.sources.flatMap((file) =>
      [...fs.readFileSync(file, "utf8").matchAll(/from\s+"(node:[^"]+)"/g)].map((match) => `${path.relative(root, file)} → ${match[1]}`)
    );

  it.each(browserSafe)("%s imports no node builtin", (name) => {
    const pkg = all.find((candidate) => candidate.name === name)!;
    expect(nodeImports(pkg)).toEqual([]);
  });

  it("the reader depends on nothing else of ours", () => {
    const reader = all.find((pkg) => pkg.name === "@tutors/reader")!;
    // Rung 7 adds the packages of the account and the server: who is signed in, the data API, the
    // anonymous database client, roles and locks, the logger and the clock. Still no package that
    // reads a course folder.
    expect(Object.keys(reader.manifest.dependencies ?? {}).filter((name) => name.startsWith("@tutors/")).sort()).toEqual([
      "@tutors/app-config",
      "@tutors/community",
      "@tutors/connect",
      "@tutors/course",
      "@tutors/data-api",
      "@tutors/i18n",
      "@tutors/identity",
      "@tutors/identity-sveltekit",
      "@tutors/logger",
      "@tutors/model",
      "@tutors/rbac",
      "@tutors/runes",
      "@tutors/runtime",
      "@tutors/themes",
      "@tutors/ui-components",
      "@tutors/ui-navigators",
      "@tutors/ui-primitives"
    ]);
  });

  it("Tutors Live, the second app, is built from the same packages and depends on no app", () => {
    const live = all.find((pkg) => pkg.name === "@tutors/live")!;
    const apps = all.filter((pkg) => pkg.dir.split(path.sep).join("/").startsWith("src/apps/")).map((pkg) => pkg.name);
    const ours = Object.keys(live.manifest.dependencies ?? {}).filter((name) => name.startsWith("@tutors/"));
    expect(ours.filter((name) => apps.includes(name))).toEqual([]);
    // Every package Live uses, the reader uses too: a second app is a new composition, not new layers.
    const reader = all.find((pkg) => pkg.name === "@tutors/reader")!;
    expect(ours.filter((name) => !(name in (reader.manifest.dependencies ?? {})))).toEqual([]);
  });

  it("and the packages it is kept away from are the ones that read folders", () => {
    for (const name of ["@tutors/gen", "@tutors/rules"]) {
      const pkg = all.find((candidate) => candidate.name === name)!;
      expect(nodeImports(pkg).length, `${name} was expected to touch the file system`).toBeGreaterThan(0);
    }
  });
});
