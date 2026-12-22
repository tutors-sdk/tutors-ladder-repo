#!/usr/bin/env node
/**
 * The front door. Rung 2 has three of the real program's six commands.
 *
 * `build` and `validate` arrive together for a reason. Once the course leaves the process as a
 * file, something outside this repository depends on its shape — and the moment that is true,
 * you need a way to say whether a given folder will produce a sound one. A published contract
 * without a checker is a promise with no way to tell it has been broken.
 *
 * Still missing: import, rewire, create. Each needs a scaffolder or an interactive prompt,
 * which is machinery rather than architecture, so they wait.
 *
 * Argument parsing is kept deliberately dumb — no yargs, no commander. A CLI framework is a
 * dependency you adopt when the flags outgrow a switch statement, and these have not.
 */
import process from "node:process";
import * as path from "node:path";
import { buildJson, buildWebsite, validateCourse } from "./tutors.ts";
import type { ReportFormat } from "../../course/rules/index.ts";
// The rung has one version, in its root package.json (docs/the-release.md).
import rung from "../../../package.json" with { type: "json" };

const usage = `Usage: tutors <command>

  website     build the course in this folder into html/, a website of its own
  build       build the course in this folder into json/tutors.json, for any reader
  validate    check a course folder: tutors validate [folder] [--format text|json] [--strict]
  --version   print the version of this rung, from its package.json

Rung 2 of the Tutors ladder. No server, no account, no database.
`;

/** `--format json` / `--format=json`, `--strict`, and at most one positional folder. */
function parseValidate(args: readonly string[]): { folder: string; format: ReportFormat; strict: boolean } | string {
  let folder = process.cwd();
  let format: ReportFormat = "text";
  let strict = false;
  let sawFolder = false;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]!;
    if (arg === "--strict") strict = true;
    else if (arg === "--format" || arg.startsWith("--format=")) {
      const value = arg.startsWith("--format=") ? arg.slice("--format=".length) : args[++index];
      if (value !== "text" && value !== "json") return `--format takes "text" or "json", not "${value ?? ""}"`;
      format = value;
    } else if (arg.startsWith("-")) return `unknown option "${arg}"`;
    else if (sawFolder) return `validate takes at most one folder, and "${arg}" is a second`;
    else {
      folder = path.resolve(arg);
      sawFolder = true;
    }
  }
  return { folder, format, strict };
}

async function main(argv: readonly string[]): Promise<number> {
  const [command, ...rest] = argv;
  switch (command) {
    case "website":
      return await buildWebsite(process.cwd());
    case "build":
      return await buildJson(process.cwd());
    case "validate": {
      const parsed = parseValidate(rest);
      if (typeof parsed === "string") {
        process.stderr.write(`tutors: ${parsed}\n\n${usage}`);
        return 1;
      }
      return validateCourse(parsed.folder, { format: parsed.format, strict: parsed.strict });
    }
    case "--version":
    case "-V":
    case "version":
      process.stdout.write(`tutors ${rung.version}\n`);
      return 0;
    case undefined:
    case "help":
    case "--help":
    case "-h":
      process.stdout.write(usage);
      return 0;
    default:
      process.stderr.write(`tutors: unknown command "${command}"\n\n${usage}`);
      return 1;
  }
}

process.exitCode = await main(process.argv.slice(2));
