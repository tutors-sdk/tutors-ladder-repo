/**
 * The Realtime messages, as the release contract holds them.
 *
 * From rung 8 the reader's server broadcasts each learning event over Realtime, and Tutors Live
 * listens. The two are deployed apart, so for a while a Live tab of the last release reads what
 * this release sends. A field it reads that is gone, or now of another type, breaks it; a field it
 * does not know about it ignores. So the messages join the contract (contract.ts):
 *
 *   an event or a field removed; a field retyped, or made optional or required    major
 *   an event or a field added                                                     minor
 *
 * The messages are read from the source, not from a second list: the `RealtimeMessages` interface
 * in @tutors/community names each event and the type it carries, and the server's one publish is
 * typed by it. The types are read from that file's text with the TypeScript parser, and each type
 * declared in the same file (`LoEvent`, `LoRecord`, `LoUser`) is opened into its fields, so a field
 * of the user inside the event is `user.fullName`. A type from another package, `IconType`, is
 * recorded by its name: a change inside it is not seen (docs/the-release.md).
 *
 * `realtimeProblems` checks the other direction: every event the source sends or listens for, as a
 * string in a publish, a send, an `events: [...]` list or an `event:` field of a file that imports
 * @tutors/realtime, is one the interface names. Written new: the mono-repo has no contract for its Realtime messages.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import ts from "typescript";

export const REALTIME_MESSAGES_FILE = path.join("src", "services", "community", "src", "types.svelte.ts");
const INTERFACE = "RealtimeMessages";

/** Each event's fields, as `field` or `outer.inner` → its type, `?` after it when the field may be missing. */
export type RealtimeContract = Record<string, Record<string, string>>;

/** The declarations in one file that a type name can open into. */
type Local = ts.InterfaceDeclaration | ts.ClassDeclaration | ts.TypeAliasDeclaration;

const nameOf = (name: ts.PropertyName, file: ts.SourceFile) => (ts.isStringLiteral(name) || ts.isIdentifier(name) ? name.text : name.getText(file));

/** The messages the rung at `root` sends, read from `RealtimeMessages`; sorted, so the same source gives the same record. */
export function realtimeContract(root: string): RealtimeContract {
  const text = fs.readFileSync(path.join(root, REALTIME_MESSAGES_FILE), "utf8");
  const file = ts.createSourceFile(REALTIME_MESSAGES_FILE, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const locals = new Map<string, Local>();
  for (const statement of file.statements) {
    if ((ts.isInterfaceDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) && statement.name) locals.set(statement.name.text, statement);
  }
  const messages = locals.get(INTERFACE);
  if (messages === undefined || !ts.isInterfaceDeclaration(messages)) throw new Error(`${REALTIME_MESSAGES_FILE} declares no interface ${INTERFACE}`);

  /** Adds the fields of `type` under `prefix` to `out`. `seen` stops a type that holds itself. */
  const open = (type: ts.TypeNode, prefix: string, optional: boolean, out: Record<string, string>, seen: Set<string>) => {
    const local = ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName) && !type.typeArguments ? locals.get(type.typeName.text) : undefined;
    if (local !== undefined && !seen.has(local.name!.text)) {
      const inside = new Set([...seen, local.name!.text]);
      if (ts.isTypeAliasDeclaration(local)) return open(local.type, prefix, optional, out, inside);
      for (const member of local.members as ts.NodeArray<ts.ClassElement | ts.TypeElement>) {
        if (!(ts.isPropertyDeclaration(member) || ts.isPropertySignature(member)) || !member.type) continue;
        if (member.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.PrivateKeyword || modifier.kind === ts.SyntaxKind.StaticKeyword)) continue;
        const name = nameOf(member.name, file);
        open(member.type, prefix ? `${prefix}.${name}` : name, member.questionToken !== undefined, out, inside);
      }
      return;
    }
    if (ts.isArrayTypeNode(type)) return open(type.elementType, `${prefix}[]`, optional, out, seen);
    if (ts.isTypeLiteralNode(type)) {
      for (const member of type.members) {
        if (ts.isPropertySignature(member) && member.type) open(member.type, `${prefix}.${nameOf(member.name, file)}`, member.questionToken !== undefined, out, seen);
      }
      return;
    }
    out[prefix] = `${type.getText(file).replace(/\s+/g, " ")}${optional ? "?" : ""}`;
  };

  const contract: RealtimeContract = {};
  for (const member of messages.members) {
    if (!ts.isPropertySignature(member) || !member.type) continue;
    const fields: Record<string, string> = {};
    open(member.type, "", false, fields, new Set());
    contract[nameOf(member.name, file)] = Object.fromEntries(Object.entries(fields).sort(([a], [b]) => (a < b ? -1 : 1)));
  }
  return Object.fromEntries(Object.entries(contract).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** What each difference between two records of the messages needs. */
export function realtimeChanges(released: RealtimeContract, current: RealtimeContract): { bump: "major" | "minor"; what: string }[] {
  const changes: { bump: "major" | "minor"; what: string }[] = [];
  for (const [event, fields] of Object.entries(released)) {
    const now = current[event];
    if (now === undefined) {
      changes.push({ bump: "major", what: `realtime event ${event} removed` });
      continue;
    }
    for (const [field, type] of Object.entries(fields)) {
      if (now[field] === undefined) changes.push({ bump: "major", what: `realtime event ${event} no longer carries ${field}` });
      else if (now[field] !== type) changes.push({ bump: "major", what: `realtime event ${event} field ${field} is now ${now[field]}, was ${type}` });
    }
    for (const field of Object.keys(now)) if (fields[field] === undefined) changes.push({ bump: "minor", what: `realtime event ${event} carries ${field}` });
  }
  for (const event of Object.keys(current)) if (!(event in released)) changes.push({ bump: "minor", what: `realtime event ${event} added` });
  return changes;
}

/** Folders under src/ that are output or installed, not source. */
const NOT_SOURCE = new Set(["node_modules", ".svelte-kit", "build", "static"]);

/** An event named as a string where the source sends or listens: a publish's second argument, a send's first, an `events` list, an `event` field. */
const EVENT_NAMES = [/\.publish\(\s*[^,()]+,\s*["'`]([^"'`]+)["'`]/g, /\.send\(\s*["'`]([^"'`]+)["'`]/g, /\bevent:\s*["'`]([^"'`]+)["'`]/g];
const EVENT_LISTS = /\bevents:\s*\[([^\]]*)\]/g;

/** Every event named in the source under `root`'s src/, with the files that name it. */
export function eventsInSource(root: string): Record<string, string[]> {
  const found: Record<string, string[]> = {};
  const add = (event: string, file: string) => {
    // The adapter joins a channel for every event and lets the gateway choose: `*` names none.
    if (event === "*") return;
    const files = (found[event] ??= []);
    if (!files.includes(file)) files.push(file);
  };
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!NOT_SOURCE.has(entry.name)) visit(full);
        continue;
      }
      if (!/\.(ts|js|svelte)$/.test(entry.name)) continue;
      const text = fs.readFileSync(full, "utf8");
      // Only code that speaks to Realtime: the logger's `event:` fields are its own.
      if (!/from\s+["']@tutors\/realtime["']/.test(text)) continue;
      const file = path.relative(root, full).split(path.sep).join("/");
      for (const pattern of EVENT_NAMES) for (const match of text.matchAll(pattern)) add(match[1]!, file);
      for (const list of text.matchAll(EVENT_LISTS)) for (const match of list[1]!.matchAll(/["'`]([^"'`]+)["'`]/g)) add(match[1]!, file);
    }
  };
  visit(path.join(root, "src"));
  return Object.fromEntries(Object.entries(found).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** One line for each event the source sends or listens for that `RealtimeMessages` does not name. */
export function realtimeProblems(root: string): string[] {
  const named = realtimeContract(root);
  return Object.entries(eventsInSource(root))
    .filter(([event]) => !(event in named))
    .map(([event, files]) => `realtime event ${event} is sent or listened for in ${files.join(", ")}, and ${REALTIME_MESSAGES_FILE.split(path.sep).join("/")}'s ${INTERFACE} does not name it`);
}
