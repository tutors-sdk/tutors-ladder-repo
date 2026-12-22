/**
 * The small course in `learn/`, which explains this rung, is built by this rung's own program.
 *
 * Not a numbered requirement: ids are shared by the whole ladder and the next free one belongs
 * to rung 4. This is a promise about the repository rather than about `tutors`, so it sits
 * beside the requirements as "the generator seam" and "the rule catalogue" do.
 *
 * The course is copied into a temporary folder called `learn` first, so the test never writes
 * into the repository and the course's id (its folder's name) is the same as under `pnpm learn`.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { buildJson, buildWebsite, validateCourse } from "../../src/apps/cli/tutors.ts";
import { TUTORS_JSON_SCHEMA } from "../../src/course/types/index.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const LEARN = path.join(here, "..", "..", "learn");

function copyOfLearn(): string {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rung-2-")), "learn");
  // Leave out what an earlier `pnpm learn` wrote, so the test sees only the course.
  const generated = [path.join(LEARN, "json"), path.join(LEARN, "html")];
  fs.cpSync(LEARN, dir, { recursive: true, filter: (source) => !generated.includes(path.resolve(source)) });
  return dir;
}

describe("the course in learn/", () => {
  it("builds with tutors build into a conforming tutors.json with exactly two topics", async () => {
    const dir = copyOfLearn();

    expect(await buildJson(dir)).toBe(0);

    const document = JSON.parse(fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8"));
    const validator = new Ajv2020({ allErrors: true, strict: false }).compile(TUTORS_JSON_SCHEMA);
    expect(validator(document), JSON.stringify(validator.errors?.slice(0, 5), null, 2)).toBe(true);
    expect(document.los.map((lo: { type: string }) => lo.type)).toEqual(["topic", "topic"]);
  });

  it("builds with tutors website", async () => {
    const dir = copyOfLearn();

    expect(await buildWebsite(dir)).toBe(0);
    expect(fs.existsSync(path.join(dir, "html", "index.html"))).toBe(true);
  });

  it("passes tutors validate with no findings at all", () => {
    let output = "";
    const code = validateCourse(copyOfLearn(), { format: "json", write: (text) => (output += text) });

    expect(JSON.parse(output)).toEqual([]);
    expect(code).toBe(0);
  });
});
