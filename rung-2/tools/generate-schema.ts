/**
 * Writes src/format/schema/tutors-json.schema.json from the TypeScript in tutors-json.ts.
 *
 *     pnpm generate:schema
 *
 * The first entry in `tools/`, and the rung that earns the directory. A tool is something a
 * *developer* runs, by hand, to produce something the project then commits — as distinct from
 * `tests/`, which nobody runs by hand and which produces nothing.
 *
 * Why generate at all? Because the contract has to exist twice: as TypeScript, so this program
 * is type-safe against it, and as plain JSON Schema, so a tool in another language can read it
 * without parsing TypeScript. Two copies of one truth is a bug waiting to happen — so one is
 * generated from the other, the generated one is committed so it shows up in review, and
 * `tests/contract/schema.test.ts` fails the build the moment they disagree.
 *
 * Generate · commit · gate. The real repository applies the same three steps to its JSON
 * schema, its api-surface reports and its Vento templates.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { schemaText } from "../src/format/schema/index.ts";

const here = path.dirname(fileURLToPath(import.meta.url));

export const SCHEMA_FILE = path.join(here, "..", "src", "format", "schema", "tutors-json.schema.json");

if (process.argv[1]?.endsWith("generate-schema.ts")) {
  fs.writeFileSync(SCHEMA_FILE, schemaText());
  process.stdout.write(`wrote ${SCHEMA_FILE}\n`);
}
