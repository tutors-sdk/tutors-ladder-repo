/**
 * Writes reports/api-surface.md: every name each package exports, and its type.
 *
 *     pnpm generate:api-surface     # rewrite the report
 *     pnpm test:architecture        # fail if the report is out of date
 *
 * **Why a package's exports deserve a committed file.** A `package.json` says what a package
 * depends on; nothing says what a package *offers*. So the offer changes by accident: someone
 * adds `export` to a helper to use it in a test, and a private detail is now something other
 * people can build on — and removing it later is a breaking change nobody agreed to.
 *
 * The report makes the surface an artefact. Widening it shows up in a diff, with a line for
 * the reviewer to ask about. The real repository keeps one report per package under `etc/`
 * and gates them with `pnpm api-report:check`; this is the same idea at one sixth the size.
 *
 * Generate · commit · gate, for the third time on this ladder — after the JSON schema and the
 * golden file. Once you have seen the pattern three times it stops being a trick and starts
 * being the answer to "how do I stop this drifting?".
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

export const REPORT_FILE = path.join(root, "reports", "api-surface.md");

/**
 * The packages, in dependency order — bottom of the graph first, which is how to read them.
 *
 * A package with an `entry` offers the names that file exports. A UI package (`files`) offers
 * files instead: its `exports` map has wildcards (`./components/*`), so every file under one is
 * importable, and the report lists each of them. A `.svelte` file is not TypeScript and
 * `ts.createProgram` cannot read one, so a component is listed by name, with whatever its
 * module script exports; its props stay in the source, as an interface's members do. A stylesheet
 * an `exports` map offers is a file too, and is listed by name: its rules are not names anybody
 * imports. `@tutors/themes` offers both, its entry point and its stylesheets.
 */
const PACKAGES: { name: string; dir: string; entry?: string; files?: true }[] = [
  { name: "@tutors/types", dir: "src/course/types" },
  { name: "@tutors/model", dir: "src/course/model" },
  { name: "@tutors/rules", dir: "src/course/rules" },
  { name: "@tutors/gen", dir: "src/course/generator" },
  { name: "@tutors/runes", dir: "src/platform/runes", entry: "src/index.svelte.ts" },
  { name: "@tutors/i18n", dir: "src/platform/i18n", entry: "src/index.ts" },
  // Rung 7: the account, the server and the database. A package whose `exports` map names several
  // files is listed file by file, as the UI packages are.
  { name: "@tutors/identity", dir: "src/platform/identity", entry: "src/index.ts" },
  { name: "@tutors/runtime", dir: "src/platform/runtime", entry: "src/index.ts" },
  { name: "@tutors/logger", dir: "src/platform/logger", entry: "src/index.ts" },
  { name: "@tutors/privacy", dir: "src/platform/privacy", entry: "src/index.ts" },
  { name: "@tutors/rbac", dir: "src/platform/rbac", files: true },
  { name: "@tutors/app-config", dir: "src/platform/app-config", files: true },
  { name: "@tutors/course", dir: "src/services/course", entry: "src/index.ts" },
  { name: "@tutors/data-api", dir: "src/services/data", entry: "src/index.ts" },
  { name: "@tutors/community", dir: "src/services/community", files: true },
  { name: "@tutors/connect", dir: "src/services/identity/connect", entry: "src/index.ts" },
  { name: "@tutors/identity-sveltekit", dir: "src/services/identity/sveltekit", files: true },
  { name: "@tutors/a11y", dir: "src/ui/accessibility", entry: "src/index.ts" },
  { name: "@tutors/themes", dir: "src/ui/themes", files: true },
  { name: "@tutors/ui-primitives", dir: "src/ui/primitives", files: true },
  { name: "@tutors/ui-navigators", dir: "src/ui/navigation", files: true },
  { name: "@tutors/ui-components", dir: "src/ui/components", files: true },
  // The reader is an application, so its surface should stay close to empty — and because
  // the report says how many exports each package has, "close to empty" is a number that
  // somebody has to change on purpose.
  { name: "@tutors/reader", dir: "src/apps/reader", entry: "src/lib/index.ts" },
  { name: "@tutors/cli", dir: "src/apps/cli", entry: "tutors.ts" }
];

interface Exported {
  name: string;
  kind: string;
  signature: string;
}

function kindOf(symbol: ts.Symbol): string {
  const flags = symbol.flags;
  if (flags & ts.SymbolFlags.Interface) return "interface";
  if (flags & ts.SymbolFlags.TypeAlias) return "type";
  if (flags & ts.SymbolFlags.Class) return "class";
  if (flags & ts.SymbolFlags.Enum) return "enum";
  if (flags & ts.SymbolFlags.Function) return "function";
  return "const";
}

/** Every name an entry point exports, with the type the compiler infers for it. */
function surfaceOf(entry: string): Exported[] {
  const program = ts.createProgram([entry], {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    allowImportingTsExtensions: true,
    // `@tutors/app-config` is JavaScript, as upstream: Vite reads its config before TypeScript is set up.
    allowJs: true,
    noEmit: true,
    skipLibCheck: true,
    strict: true
  });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(entry);
  if (source === undefined) throw new Error(`cannot read ${entry}`);

  const moduleSymbol = checker.getSymbolAtLocation(source);
  if (moduleSymbol === undefined) return [];

  return checker
    .getExportsOfModule(moduleSymbol)
    .map((symbol): Exported => {
      const resolved = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      const kind = kindOf(resolved);
      const declaration = resolved.declarations?.[0];
      return { name: symbol.getName(), kind, signature: signatureOf(checker, kind, declaration, resolved) };
    })
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind.localeCompare(b.kind)));
}

/**
 * How much of a declaration belongs in the report. Enough that widening it is visible,
 * little enough that the file stays readable — a report nobody reads gates nothing.
 */
const LIMIT = 110;

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();
const cap = (text: string) => (text.length <= LIMIT ? text : `${text.slice(0, LIMIT - 1)}…`);

function signatureOf(checker: ts.TypeChecker, kind: string, declaration: ts.Declaration | undefined, symbol: ts.Symbol): string {
  // A shape's name is its contract; its members change constantly and belong in the source.
  if (kind === "interface" || kind === "class" || kind === "enum") return "";
  if (declaration === undefined) return "unknown";

  // A type alias has no value, so the checker would say `any`. Its own text is the signature.
  if (kind === "type" && ts.isTypeAliasDeclaration(declaration)) return cap(oneLine(declaration.type.getText()));

  return cap(oneLine(checker.typeToString(checker.getTypeOfSymbolAtLocation(symbol, declaration), undefined, ts.TypeFormatFlags.NoTruncation)));
}

/** Every file a wildcard `exports` map offers, as the specifier a consumer would write. */
function exportedFiles(dir: string): { specifier: string; file: string }[] {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, dir, "package.json"), "utf8")) as { exports: Record<string, string> };
  const found: { specifier: string; file: string }[] = [];
  for (const [key, target] of Object.entries(manifest.exports)) {
    if (!key.includes("*")) {
      found.push({ specifier: key, file: path.join(root, dir, target) });
      continue;
    }
    const [keyBefore, keyAfter = ""] = key.split("*");
    const [targetBefore, targetAfter = ""] = target.split("*");
    const base = path.join(root, dir, targetBefore!);
    for (const entry of fs.readdirSync(base, { withFileTypes: true, recursive: true })) {
      if (!entry.isFile()) continue;
      const relative = path.relative(base, path.join(entry.parentPath, entry.name)).split(path.sep).join("/");
      if (!relative.endsWith(targetAfter) || !/\.(ts|svelte|css)$/.test(relative)) continue;
      const match = relative.slice(0, relative.length - targetAfter.length);
      found.push({ specifier: `${keyBefore}${match}${keyAfter}`, file: path.join(base, relative) });
    }
  }
  return found.sort((a, b) => a.specifier.localeCompare(b.specifier));
}

/** What a component's module script exports, read from the source as written. */
function moduleExportsOf(file: string): string[] {
  const source = fs.readFileSync(file, "utf8");
  const script = /<script\b[^>]*\b(module|context="module")[^>]*>([\s\S]*?)<\/script>/.exec(source)?.[2] ?? "";
  return [...script.matchAll(/export\s+(const|let|function|interface|type)\s+(\w+)/g)].map((m) => `export ${m[1]} ${m[2]}`).sort();
}

function filesSurface(dir: string): string[] {
  return exportedFiles(dir).flatMap(({ specifier, file }) => {
    if (file.endsWith(".svelte")) return [`// ${specifier}`, `export component ${path.basename(file, ".svelte")}`, ...moduleExportsOf(file)];
    if (file.endsWith(".css")) return [`// ${specifier}`, `stylesheet ${path.basename(file)}`];
    return [`// ${specifier}`, ...surfaceOf(file).map(line)];
  });
}

const line = (item: Exported) => {
  const joiner = item.kind === "type" ? " = " : ": ";
  return item.signature === "" ? `export ${item.kind} ${item.name}` : `export ${item.kind} ${item.name}${joiner}${item.signature}`;
};

function render(): string {
  const lines = [
    "# API surface",
    "",
    "> Generated by `tools/api-surface.ts`. Do not edit by hand — run `pnpm generate:api-surface`.",
    "> `tests/architecture/packages.test.ts` fails when this file and the code disagree.",
    "",
    "Every name each package offers to the others. Widening a surface is a decision, and it",
    "belongs in a diff where somebody can ask about it.",
    ""
  ];

  for (const pkg of PACKAGES) {
    if (pkg.files) {
      const surface = filesSurface(pkg.dir);
      const files = surface.filter((text) => text.startsWith("// ")).length;
      lines.push(`## ${pkg.name}`, "", `\`${pkg.dir}\` — ${files} files, ${surface.length - files} exports`, "", "```ts", ...surface, "```", "");
      continue;
    }
    const exports = surfaceOf(path.join(root, pkg.dir, pkg.entry ?? "index.ts"));
    lines.push(`## ${pkg.name}`, "", `\`${pkg.dir}\` — ${exports.length} exports`, "", "```ts", ...exports.map(line), "```", "");
  }

  return lines.join("\n");
}

export const reportText = render;

if (process.argv[1]?.endsWith("api-surface.ts")) {
  const text = render();
  if (process.argv.includes("--write")) {
    fs.mkdirSync(path.dirname(REPORT_FILE), { recursive: true });
    fs.writeFileSync(REPORT_FILE, text);
    process.stdout.write(`wrote ${REPORT_FILE}\n`);
  } else {
    process.stdout.write(text);
  }
}
