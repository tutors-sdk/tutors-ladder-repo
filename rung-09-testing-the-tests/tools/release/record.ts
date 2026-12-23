/**
 * Writes reports/released/: the contract of the release just made, for the next one to compare
 * with.
 *
 *     pnpm release:record
 *
 * Run it on the release's tag, after the release, and commit what it writes in a small pull
 * request of its own. From then on `release:check` compares the contract with this record and
 * refuses a bump too small for the difference (contract.ts).
 *
 * From rung 9 it also records the floors and budgets the release was made with (floors.ts), so
 * the next release cannot be made with looser ones.
 *
 * It rewrites the folder from the tree as it stands, so the same tree always gives the same
 * bytes, and the record changes only when the contract or the floors do. `release:pack` never touches it:
 * packing describes the release being made, recording describes the one that was.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { ROOT } from "./check.ts";
import { currentContract, RELEASED, recordedFiles } from "./contract.ts";
import { FLOORS_RECORD, floorsRecord } from "./floors.ts";

/** Replaces `root`'s reports/released/ with the record of its contract and its floors at its version. Returns the files written. */
export function record(root: string = ROOT): string[] {
  const { version } = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const dir = path.join(root, RELEASED);
  const files = { ...recordedFiles(currentContract(root), version), [FLOORS_RECORD]: floorsRecord(root) };
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), text);
  return Object.keys(files);
}

if (/[\\/]release[\\/]record\.ts$/.test(process.argv[1] ?? "")) {
  const files = record();
  process.stdout.write(`release:record: wrote ${files.join(", ")} to ${RELEASED.split(path.sep).join("/")}/; commit them\n`);
}
