/**
 * The requirements in website.feature, as tests.
 *
 * Rung 1 keeps the Gherkin and the test side by side rather than wiring a step-definition
 * runner. The rule each test proves is named in its title, so the feature file and this file
 * can be read against each other. The real repository runs the .feature files directly; that
 * machinery arrives with the rung that earns it.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildWebsite, type Generator } from "../../src/tutors.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.join(here, "..", "fixtures", "course");

function tempCourse(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rung-1-"));
  fs.cpSync(fixture, dir, { recursive: true });
  return dir;
}

describe("Rule: a failed build never leaves a site behind", () => {
  it("exits 1 and copies no assets when static generation fails", async () => {
    const dir = tempCourse();
    let assetsCopied = false;

    const failing: Generator = {
      parseCourse: (folder) => [{ title: "x", los: [] } as never, { courseRoot: folder, files: [], lrs: [] } as never],
      generateStaticSite: async () => false,
      copyAssets: () => {
        assetsCopied = true;
      }
    };

    const code = await buildWebsite(dir, failing);

    expect(code).toBe(1);
    expect(assetsCopied).toBe(false);
  });
});

describe("Rule: a folder that is not a course is refused", () => {
  it("exits 1 without parsing when course.md is absent", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rung-1-empty-"));
    let parsed = false;

    const watching: Generator = {
      parseCourse: ((folder: string) => {
        parsed = true;
        return [{} as never, {} as never];
      }) as never,
      generateStaticSite: async () => true,
      copyAssets: () => {}
    };

    const code = await buildWebsite(dir, watching);

    expect(code).toBe(1);
    expect(parsed).toBe(false);
  });
});

describe("Rule: a course of files alone builds into a site", () => {
  it("writes html/index.html and exits 0", async () => {
    const dir = tempCourse();

    const code = await buildWebsite(dir);

    expect(code).toBe(0);
    expect(fs.existsSync(path.join(dir, "html", "index.html"))).toBe(true);
  });
});
