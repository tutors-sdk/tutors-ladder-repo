import * as path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import rung from "../../package.json" with { type: "json" };

/**
 * The CLI's front door, run in this process rather than as a child, so the coverage floor of
 * src/apps/cli/** measures it. Rule 0064 (release.feature) runs the same commands as an author
 * would, in a process of their own; this file adds nothing to what is proved, only to what is
 * measured. main.ts runs its command when it is imported, so each case imports a fresh copy with
 * the arguments set first, and the commands it hands over to are stood in for.
 */
async function run(...args: string[]): Promise<{ code: number | string | null | undefined; out: string; err: string }> {
  const argv = process.argv;
  const exitCode = process.exitCode;
  let out = "";
  let err = "";
  const stdout = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => ((out += String(chunk)), true));
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation((chunk) => ((err += String(chunk)), true));
  try {
    process.argv = [argv[0]!, "main.ts", ...args];
    vi.resetModules();
    // The commands themselves are proved elsewhere (build.feature, validate.feature, website.feature);
    // here each reports what it was asked to do.
    vi.doMock("../../src/apps/cli/tutors.ts", () => ({
      buildWebsite: async (folder: string) => (process.stdout.write(`website ${folder}\n`), 0),
      buildJson: async (folder: string) => (process.stdout.write(`build ${folder}\n`), 0),
      validateCourse: (folder: string, options: unknown) => (process.stdout.write(`validate ${folder} ${JSON.stringify(options)}\n`), 0)
    }));
    await import("../../src/apps/cli/main.ts");
    return { code: process.exitCode, out, err };
  } finally {
    stdout.mockRestore();
    stderr.mockRestore();
    process.argv = argv;
    process.exitCode = exitCode;
  }
}

describe("the tutors command, in this process", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.doUnmock("../../src/apps/cli/tutors.ts");
  });

  it.each(["--version", "-V", "version"])("prints the rung's one version for %s and exits zero", async (flag) => {
    expect(await run(flag)).toEqual({ code: 0, out: `tutors ${rung.version}\n`, err: "" });
  });

  it.each([[], ["help"], ["--help"], ["-h"]])("prints its usage for %j, and names --version in it", async (...args: string[]) => {
    const { code, out } = await run(...args);
    expect(code).toBe(0);
    expect(out).toContain("--version   print the version of this rung");
  });

  it("hands website, build and validate to their commands, with validate's folder and options", async () => {
    const here = process.cwd();
    expect((await run("website")).out).toBe(`website ${here}\n`);
    expect((await run("build")).out).toBe(`build ${here}\n`);
    expect((await run("validate")).out).toBe(`validate ${here} {"format":"text","strict":false}\n`);
    const folder = path.resolve("course");
    expect((await run("validate", "course", "--format", "json", "--strict")).out).toBe(`validate ${folder} {"format":"json","strict":true}\n`);
    expect((await run("validate", "--format=text")).out).toBe(`validate ${here} {"format":"text","strict":false}\n`);
  });

  it("refuses an unknown command, and a bad validate option, with its usage", async () => {
    const unknown = await run("publish");
    expect(unknown.code).toBe(1);
    expect(unknown.err).toContain('tutors: unknown command "publish"');
    const option = await run("validate", "--format", "yaml");
    expect(option.code).toBe(1);
    expect(option.err).toContain('--format takes "text" or "json", not "yaml"');
    const folders = await run("validate", "a", "b");
    expect(folders.err).toContain('validate takes at most one folder, and "b" is a second');
    expect((await run("validate", "--loud")).err).toContain('unknown option "--loud"');
  });
});
