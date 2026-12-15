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

/** The packages, in dependency order — bottom of the graph first, which is how to read them. */
const PACKAGES = [
  { name: "@tutors/types", dir: "src/format/types" },
  { name: "@tutors/model", dir: "src/format/model" },
  { name: "@tutors/rules", dir: "src/format/rules" },
  { name: "@tutors/gen", dir: "src/authoring/gen" },
  { name: "@tutors/static", dir: "src/reading/static" },
  { name: "@tutors/course", dir: "src/packages/svelte/course", entry: "src/course.ts" },
  // The reader is an application, so its surface should stay close to empty — and because
  // the report says how many exports each package has, "close to empty" is a number that
  // somebody has to change on purpose. The components are not in it: a `.svelte` file is
  // not TypeScript, and `ts.createProgram` cannot read one. Rung 5, where components become
  // something you publish, is where that stops being acceptable.
  { name: "@tutors/reader", dir: "src/reading/reader", entry: "src/lib/index.ts" },
  { name: "@tutors/cli", dir: "src/cli", entry: "tutors.ts" }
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

function render(): string {
  const lines = [
    "# API surface",
    "",
    "> Generated by `tools/api-surface.ts`. Do not edit by hand — run `pnpm generate:api-surface`.",
    "> `tests/architecture/api-surface.test.ts` fails when this file and the code disagree.",
    "",
    "Every name each package offers to the others. Widening a surface is a decision, and it",
    "belongs in a diff where somebody can ask about it.",
    ""
  ];

  for (const pkg of PACKAGES) {
    const entry = path.join(root, pkg.dir, pkg.entry ?? "index.ts");
    const exports = surfaceOf(entry);
    lines.push(`## ${pkg.name}`, "", `\`${pkg.dir}\` — ${exports.length} exports`, "", "```ts");
    for (const item of exports) {
      const joiner = item.kind === "type" ? " = " : ": ";
      lines.push(item.signature === "" ? `export ${item.kind} ${item.name}` : `export ${item.kind} ${item.name}${joiner}${item.signature}`);
    }
    lines.push("```", "");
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
