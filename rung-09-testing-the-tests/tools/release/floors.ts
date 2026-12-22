/**
 * The floors and budgets a release was made with, held from one release to the next.
 *
 * `pnpm check:ratchets` refuses a change that loosens a floor, a budget or a list of known findings
 * against the commit before it (tools/scripts/checks/ratchets.ts). A release is a longer step than a
 * commit: twenty pull requests can each hold against the one before and still, between them, take a
 * floor below the one the last release was made with, if one of them was merged with the check
 * overridden. So `release:record` writes the floors as they were at the release
 * (reports/released/floors.json), and `release:check` compares the floors of the release being made
 * with that record, by the same rules as the ratchet check: a floor may rise and never fall, a
 * budget may fall and never rise, and a list of known findings may only shrink. A looser floor is
 * refused whatever the version: a major release changes what a user may rely on, not how well the
 * code is tested.
 *
 * The files held are the ratchet check's, less rung 8's `src/` manifest, which is not a floor.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { loosenings, RATCHETED } from "../scripts/checks/ratchets.ts";
import { ratchet } from "../scripts/checks/lib/ratchet.ts";
import { RELEASED } from "./contract.ts";

export const FLOORS_RECORD = "floors.json";

/** The files whose numbers and lists a release is held to. */
export const HELD: readonly string[] = RATCHETED.filter((file) => !file.endsWith(".sha256"));

const findings = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));

/** Each held file's text, with LF line endings; a file the rung does not have is left out. */
export function currentFloors(root: string): Record<string, string> {
  const floors: Record<string, string> = {};
  for (const file of HELD) {
    const full = path.join(root, file);
    if (fs.existsSync(full)) floors[file] = fs.readFileSync(full, "utf8").replaceAll("\r\n", "\n");
  }
  return floors;
}

/** reports/released/floors.json: the held files as they are now. Same tree, same bytes. */
export function floorsRecord(root: string): string {
  return `${JSON.stringify(currentFloors(root), null, 2)}\n`;
}

/**
 * Every way `current` is looser than `released`, the floors `version` was released with. A list of
 * known findings is compared with lib/ratchet.ts, as the suite-health and EARS checks compare theirs;
 * a JSON file of floors or budgets with the ratchet check's `loosenings`.
 */
export function floorChanges(released: Record<string, string>, current: Record<string, string>, version: string): string[] {
  const looser = Object.entries(released).flatMap(([file, was]) => {
    const now = current[file];
    if (now === undefined) return [`removed: ${file}`];
    if (file.endsWith(".txt")) return ratchet(findings(now), findings(was)).added.map((line) => `added: ${file} ${line}`);
    return loosenings(file, was, now);
  });
  return looser.map((what) => `${what}, looser than ${version} was released with; floors only go up, budgets down, and known findings only shrink`);
}

/** The floors problems of releasing the rung at `root`: none before the first release with a floors record. */
export function floorProblems(root: string): string[] {
  const dir = path.join(root, RELEASED);
  const record = path.join(dir, FLOORS_RECORD);
  if (!fs.existsSync(record) || !fs.existsSync(path.join(dir, "release.json"))) return [];
  const { version } = JSON.parse(fs.readFileSync(path.join(dir, "release.json"), "utf8"));
  return floorChanges(JSON.parse(fs.readFileSync(record, "utf8")), currentFloors(root), version);
}
