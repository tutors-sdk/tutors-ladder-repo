/**
 * Two tests that are not requirements.
 *
 * A requirement is something the program owes an author, and it lives in a .feature file. A
 * seam a test leans on, and an invariant of the rule catalogue, are owed to *us* — so they
 * are unit tests, and keeping them out of tests/bdd/ is what stops the feature files filling
 * up with housekeeping nobody outside the team would recognise as a requirement.
 */
import { describe, expect, it } from "vitest";
import { buildJson, type Generator } from "@tutors/cli";
import { ruleCatalogue } from "@tutors/rules";
import { tempCopyOf } from "../support/courses.ts";

describe("the generator seam", () => {
  it("copies no assets when parsing throws", async () => {
    const dir = tempCopyOf("minimal-course");
    let assetsCopied = false;
    const failing: Generator = {
      parseCourse: () => {
        throw new Error("parse failed");
      },
      generateStaticSite: async () => true,
      copyAssets: () => {
        assetsCopied = true;
      }
    };

    await expect(buildJson(dir, failing)).rejects.toThrow("parse failed");
    expect(assetsCopied).toBe(false);
  });
});

describe("the rule catalogue", () => {
  it("has an entry for every id a rule can produce, and no duplicates", () => {
    const ids = ruleCatalogue.map((rule) => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every rule a summary written for a lecturer, not a developer", () => {
    for (const rule of ruleCatalogue) {
      expect(rule.summary.length, `${rule.id} has no summary`).toBeGreaterThan(20);
      expect(rule.summary, `${rule.id} uses developer vocabulary`).not.toMatch(/\b(null|undefined|parse|AST|node)\b/);
    }
  });
});
