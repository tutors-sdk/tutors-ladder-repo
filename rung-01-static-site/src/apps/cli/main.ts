#!/usr/bin/env node
/**
 * The front door. Rung 1 of the ladder has one command.
 *
 * The real `tutors` program has six — build, website, validate, import, rewire, create. Five of
 * them need something this rung does not have yet: a reader to build *for*, a schema to validate
 * *against*, a scaffolder. They arrive on later rungs. `website` needs nothing but files, which
 * is exactly why it is the whole of rung 1.
 */
import process from "node:process";
import { buildWebsite } from "./tutors.ts";
// The rung has one version, in its root package.json (docs/the-release.md).
import rung from "../../../package.json" with { type: "json" };

const usage = `Usage: tutors website

  website     build the course in this folder into html/, a website of its own
  --version   print the version of this rung, from its package.json

Rung 1 of the Tutors ladder. One command, no server, no account, no database.
`;

async function main(argv: readonly string[]): Promise<number> {
  const [command] = argv;
  switch (command) {
    case "website":
      return await buildWebsite(process.cwd());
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
