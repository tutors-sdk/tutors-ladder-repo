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

/** Every workspace package, found the way pnpm finds them. */
function packages(): Package[] {
  const dirs = globDirs(path.join(root, "src"), 2);
  return dirs
    .filter((dir) => fs.existsSync(path.join(dir, "package.json")))
    .map((dir) => ({
      name: JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).name,
      dir: path.relative(root, dir),
      manifest: JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")),
      sources: tsFilesUnder(dir)
    }));
}

function globDirs(from: string, depth: number): string[] {
  if (depth === 0) return [from];
  return fs
    .readdirSync(from, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== "node_modules")
    .flatMap((entry) => globDirs(path.join(from, entry.name), depth - 1));
}

function tsFilesUnder(dir: string): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".ts") && !entry.parentPath.includes("node_modules"))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

/** Every `@tutors/…` specifier a file imports, as written. */
function tutorsImports(file: string): string[] {
  const source = fs.readFileSync(file, "utf8");
  return [...source.matchAll(/from\s+"(@tutors\/[^"]+)"/g)].map((match) => match[1]!);
}

const all = packages();

describe("every level-2 folder under src/ is a package", () => {
  it("found the five", () => {
    expect(all.map((pkg) => pkg.name).sort()).toEqual(["@tutors/cli", "@tutors/gen", "@tutors/model", "@tutors/rules", "@tutors/types"]);
  });

  it("gives each one exactly one entry point", () => {
    // One door. Node enforces this at runtime too — a deep import fails with
    // ERR_PACKAGE_PATH_NOT_EXPORTED — but a test says so before anyone runs anything.
    for (const pkg of all) {
      expect(Object.keys(pkg.manifest.exports ?? {}), `${pkg.name} should export exactly "."`).toEqual(["."]);
    }
  });
});

describe("nothing reaches past an entry point", () => {
  it("imports no @tutors/<package>/<path>", () => {
    const deep = all.flatMap((pkg) =>
      pkg.sources.flatMap((file) =>
        tutorsImports(file)
          .filter((specifier) => specifier.split("/").length > 2)
          .map((specifier) => `${path.relative(root, file)} → ${specifier}`)
      )
    );

    expect(deep, "a deep import ties a consumer to a file name; import from the package instead").toEqual([]);
  });
});

describe("package.json describes the graph, rather than hoping", () => {
  it("declares every workspace package it imports", () => {
    const undeclared: string[] = [];
    for (const pkg of all) {
      const declared = new Set(Object.keys(pkg.manifest.dependencies ?? {}));
      for (const file of pkg.sources) {
        for (const specifier of tutorsImports(file)) {
          if (!declared.has(specifier)) undeclared.push(`${pkg.name} imports ${specifier} (in ${path.relative(root, file)}) but does not depend on it`);
        }
      }
    }

    expect([...new Set(undeclared)]).toEqual([]);
  });

  it("imports every workspace package it declares", () => {
    const unused: string[] = [];
    for (const pkg of all) {
      const imported = new Set(pkg.sources.flatMap(tutorsImports));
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
  // `reportText()` builds a TypeScript program per package, five of them on this rung. That
  // takes a few seconds on a quiet machine and more while the rest of the suite runs beside
  // it, so this one test is given longer than vitest's five-second default.
  it("is what the packages currently offer", () => {
    expect(fs.readFileSync(REPORT_FILE, "utf8"), "reports/api-surface.md is out of date — run `pnpm generate:api-surface` and read the diff").toBe(reportText());
  }, 30_000);
});
