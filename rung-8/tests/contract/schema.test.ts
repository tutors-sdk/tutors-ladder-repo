/**
 * The two gates that make a published contract mean something.
 *
 * **Drift.** `tutors-json.schema.json` is generated from `tutors-json.ts` and committed. Two
 * copies of one truth is a bug waiting to happen, so this test fails the moment they disagree
 * and tells you the one command that fixes it.
 *
 * **Golden output.** `minimal-course.json` is the document this generator writes for this
 * course today, checked in. Any change to the generator that changes its output shows up as a
 * diff in review — which is the whole point. The failure message is the test's real product:
 * "if the change is intended, run `pnpm generate:golden`" is a gate people keep; "expected
 * 8143 to be 8211" is a gate people delete.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildJson } from "@tutors/cli";
import { schemaText } from "@tutors/types";
import { tempCopyOf } from "../support/courses.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_FILE = path.join(here, "..", "..", "src", "course", "types", "tutors-json.schema.json");
const GOLDEN = path.join(here, "golden", "minimal-course.json");

describe("the published schema", () => {
  it("is the file the TypeScript would generate", () => {
    expect(fs.readFileSync(SCHEMA_FILE, "utf8"), "tutors-json.schema.json is stale — run `pnpm generate:schema`").toBe(schemaText());
  });

  it("declares every kind this rung's reader draws, the quiz, the notebook and the whiteboard among them", () => {
    // Until rung 8 the contract left these three out: listing them would have promised a document
    // no rung could draw. Now the reader draws all three, and the generator writes the fields a
    // notebook and a whiteboard add. The vocabulary in course/model/ and the contract agree again.
    const schema = JSON.parse(fs.readFileSync(SCHEMA_FILE, "utf8"));
    const published = JSON.stringify(schema);
    for (const kind of ["quiz", "notebook", "whiteboard"]) {
      expect(published, `the contract cannot carry a ${kind}`).toContain(`"${kind}"`);
    }
    expect(Object.keys(schema.$defs)).toEqual(expect.arrayContaining(["notebookCell", "notebookOutput"]));
    for (const field of ["cells", "kernelLanguage", "kernelName", "excalidraw", "excalidrawFile"]) {
      expect(published, `the contract does not declare ${field}`).toContain(`"${field}"`);
    }
  });
});

describe("the generator's output", () => {
  it("is byte for byte what minimal-course.json records", async () => {
    const dir = tempCopyOf("minimal-course");
    await buildJson(dir);

    const built = JSON.parse(fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8"));

    expect(built, "the generator's output changed — if that is intended, run `pnpm generate:golden` and read the diff").toEqual(JSON.parse(fs.readFileSync(GOLDEN, "utf8")));
  });

  it("is the same on a second run", async () => {
    // The course's id is its folder's name, so an unnamed temporary folder would make a
    // different document every run — and the golden above could not exist. Worth a test of
    // its own, because the day something else goes non-deterministic this is what catches it.
    const [first, second] = await Promise.all(
      [1, 2].map(async () => {
        const dir = tempCopyOf("minimal-course");
        await buildJson(dir);
        return fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8");
      })
    );

    expect(first).toBe(second);
  });
});
