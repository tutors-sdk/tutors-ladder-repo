/**
 * Stored state outlives a release: what the reader keeps in a student's browser, and the words
 * it can show, read from the code so the release contract can compare them.
 *
 * A student's preferences are written to localStorage and a cookie by one release and read back
 * by the next. Rename a key, or stop accepting a value, and the next release quietly forgets what
 * the student chose. So each stored key, with the values the reader accepts for it, is part of
 * the contract (contract.ts): a key or a value gone needs a major release, one added a minor.
 *
 * The values are read from the source that defines them, not from a second list: the theme
 * service's table of themes, its display modes and card styles, the code styles, the supported
 * languages. The services cannot be imported here (they are Svelte runes, compiled only inside a
 * build), so each preference names its file and how to find its values there. tests/component/
 * stored-state.test.ts holds every reader below equal to what the running services accept.
 *
 * `storedKeys` finds every key the source writes, so a new one cannot be stored without the
 * contract knowing: `unrecordedPreferences` names it, and `release:check` refuses.
 *
 * The message keys are English's catalogue: the other five languages hold exactly its keys
 * (Rule 0022, in preferences.feature).
 */
import * as fs from "node:fs";
import * as path from "node:path";

const THEMES = path.join("src", "ui", "themes", "src", "services", "themes.svelte.ts");
const CODE_THEMES = path.join("src", "services", "course", "src", "markdown", "services", "code-themes.ts");
const I18N = path.join("src", "platform", "i18n", "src", "index.ts");
const CONNECT = path.join("src", "services", "identity", "connect", "src", "services", "connect.svelte.ts");
export const MESSAGES_FILE = path.join("src", "platform", "i18n", "src", "messages", "en.ts");

/** A stored preference: where the reader keeps it, the file that defines its values, and how to read them there. */
interface Preference {
  key: string;
  file: string;
  values: (source: string) => string[];
}

/** The double-quoted strings in a piece of source. */
const strings = (text: string | undefined) => [...(text ?? "").matchAll(/"([^"\\]*)"/g)].map((match) => match[1]!);
/** The `name: "…"` entries in a piece of source. */
const names = (text: string | undefined) => [...(text ?? "").matchAll(/\bname:\s*"([^"]+)"/g)].map((match) => match[1]!);

export const PREFERENCES: Preference[] = [
  { key: "localStorage.theme", file: THEMES, values: (source) => names(/\bthemes:\s*\[([\s\S]*?)\]\s*as Theme\[\]/.exec(source)?.[1]) },
  { key: "localStorage.modeCurrent", file: THEMES, values: (source) => strings(/const displayModes\b[^=]*=\s*\[([^\]]*)\]/.exec(source)?.[1]) },
  { key: "localStorage.cardStyle", file: THEMES, values: (source) => strings(/const cardStyles\b[^=]*=\s*\[([^\]]*)\]/.exec(source)?.[1]) },
  // Written as `String(full)` from a boolean, and read back as `=== "true"`.
  { key: "localStorage.fullWidthReading", file: THEMES, values: (source) => (/localStorage\.fullWidthReading\s*=\s*String\(/.test(source) ? ["false", "true"] : []) },
  {
    key: "localStorage.codeTheme",
    file: CODE_THEMES,
    values: (source) => [...strings(/\bAUTO_CODE_THEME\s*=\s*("[^"]*")/.exec(source)?.[1]), ...names(/\bshikiThemes\b[^=]*=\s*\[([\s\S]*?)\];/.exec(source)?.[1])]
  },
  { key: "cookie.locale", file: I18N, values: (source) => strings(/\bSUPPORTED_LOCALES\s*=\s*\[([^\]]*)\]/.exec(source)?.[1]) },
  // From rung 8: whether this browser shares presence, written as `true` or as the strings "true" and "false".
  { key: "localStorage.share", file: CONNECT, values: (source) => [...source.matchAll(/\blocalStorage\.share\s*=\s*(?:[\w.]+\s*=\s*)?"?(true|false)"?/g)].map((match) => match[1]!) }
];

/** The files the contract's preferences and messages are read from, and the files that store them: what a copy of the rung at `root` needs for its contract. */
export function storedSources(root: string): string[] {
  return [...new Set([...PREFERENCES.map((preference) => preference.file), MESSAGES_FILE, ...[...storedKeys(root).values()].flat()])].sort();
}

/**
 * Keys the source writes that are not a student's preference, each with the reason. They are
 * still found by `storedKeys`, so a new one has to be added here, on purpose, with its reason.
 */
export const NOT_PREFERENCES: Record<string, string> = {
  "localStorage[forceTheme]": "marks that a forced theme was applied once; only initDisplay(theme, mode) writes it, and the reader calls initDisplay() with neither",
  "localStorage.loginCourse": "the course a sign-in started from, written before the browser goes to GitHub and removed when it comes back; it outlives a page, not a release",
  "localStorage.courseVisits": "the courses an anonymous reader has visited, as JSON: course ids, not a set of values to compare; its shape is CourseVisit's, which reports/api-surface.md holds",
  "localStorage.tutorsTimeId": "a random id for this browser, made once with crypto.randomUUID(); every value is accepted, so there is no set of values to compare",
  "localStorage.sentiment": "written when a student chooses a sentiment, and never read back: the reader takes the sentiment from the student's stored status (GET /api/me)"
};

const WRITES = [
  { pattern: /\blocalStorage\.(\w+)\s*=(?!=)/g, key: (match: RegExpMatchArray) => `localStorage.${match[1]}` },
  { pattern: /\blocalStorage\[([^\]]+)\]\s*=(?!=)/g, key: (match: RegExpMatchArray) => `localStorage[${match[1]}]` },
  { pattern: /\bdocument\.cookie\s*=\s*[`"'](\w+)=/g, key: (match: RegExpMatchArray) => `cookie.${match[1]}` }
];

/** Every source file under `src`, without dependencies or build output. */
function sourceFiles(root: string, dir = "src"): string[] {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full, { withFileTypes: true }).flatMap((entry) => {
    const relative = path.join(dir, entry.name);
    if (entry.isDirectory()) return ["node_modules", ".svelte-kit", "build", "static"].includes(entry.name) ? [] : sourceFiles(root, relative);
    return /\.(ts|js|svelte)$/.test(entry.name) ? [relative] : [];
  });
}

/** Every key the source at `root` stores in the browser, with the files that store it. */
export function storedKeys(root: string): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const file of sourceFiles(root)) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    for (const { pattern, key } of WRITES) {
      for (const match of source.matchAll(pattern)) {
        const files = found.get(key(match)) ?? [];
        if (!files.includes(file)) files.push(file);
        found.set(key(match), files);
      }
    }
  }
  return found;
}

/** Each stored preference and the values the reader accepts for it, sorted, so the same code gives the same record. */
export function storedPreferences(root: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const preference of PREFERENCES) {
    const values = [...new Set(preference.values(fs.readFileSync(path.join(root, preference.file), "utf8")))].sort();
    if (values.length === 0) throw new Error(`tools/release/stored.ts finds no values for ${preference.key} in ${preference.file.split(path.sep).join("/")}; the code moved, so tell PREFERENCES where`);
    out[preference.key] = values;
  }
  return Object.fromEntries(Object.keys(out).sort().map((key) => [key, out[key]!]));
}

/**
 * One line for each key the source stores that the contract does not record, for each key the
 * contract records that nothing stores any more, and for each preference whose values can no
 * longer be found where PREFERENCES says they are. Until there are none, the contract cannot be
 * read truly.
 */
export function unrecordedPreferences(root: string): string[] {
  const known = new Set([...PREFERENCES.map((preference) => preference.key), ...Object.keys(NOT_PREFERENCES)]);
  const stored = storedKeys(root);
  const gone = PREFERENCES.filter((preference) => !stored.has(preference.key)).map(
    (preference) => `PREFERENCES in tools/release/stored.ts records ${preference.key}, but nothing under src/ stores it; if it is gone, take it out, and the release is a major one`
  );
  const unknown = [...stored]
    .filter(([key]) => !known.has(key))
    .map(([key, files]) => `${files.map((file) => file.split(path.sep).join("/")).join(", ")} stores ${key}, which the release contract does not record; add it to PREFERENCES in tools/release/stored.ts`);
  const lost = PREFERENCES.filter((preference) => {
    const file = path.join(root, preference.file);
    return !fs.existsSync(file) || preference.values(fs.readFileSync(file, "utf8")).length === 0;
  }).map((preference) => `tools/release/stored.ts finds no values for ${preference.key} in ${preference.file.split(path.sep).join("/")}; the code moved, so tell PREFERENCES where`);
  return [...unknown, ...gone, ...lost];
}

/** English's message keys, sorted. The catalogue is one object literal, one `"key": "text",` to a line. */
export function messageKeys(root: string): string[] {
  const source = fs.readFileSync(path.join(root, MESSAGES_FILE), "utf8");
  const body = /const en = \{([\s\S]*?)\r?\n\}(?: as const)?;/.exec(source)?.[1];
  if (body === undefined) throw new Error(`${MESSAGES_FILE.split(path.sep).join("/")} is not one \`const en = { … }\` any more; tell messageKeys how to read it`);
  return [...body.matchAll(/^\s*"([^"]+)":/gm)].map((match) => match[1]!).sort();
}
