/**
 * What `tutors build` is required to do, and the proof.
 *
 * Requirement ids continue from rung 1's 0001–0006 and never restart: an id belongs to a
 * sentence for good, so a reader climbing the ladder can follow one requirement from the rung
 * that introduced it to the rung that complicates it.
 */
import { beforeAll, describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { buildJson, type Generator } from "../../src/apps/cli/tutors.ts";
import { TUTORS_JSON_SCHEMA } from "../../src/course/types/index.ts";
import { courseOf, filesUnder, tempCopyOf } from "../support/courses.ts";

const validator = new Ajv2020({ allErrors: true, strict: false }).compile(TUTORS_JSON_SCHEMA);

describe("0007: When the target folder holds a valid course, tutors shall write tutors.json to json/ and exit zero.", () => {
  it("writes json/tutors.json and exits 0", async () => {
    const dir = tempCopyOf("minimal-course");

    const code = await buildJson(dir);

    expect(code).toBe(0);
    expect(fs.existsSync(path.join(dir, "json", "tutors.json"))).toBe(true);
  });

  it("copies the assets the course references beside it", async () => {
    const dir = tempCopyOf("minimal-course");

    await buildJson(dir);

    const copied = filesUnder(path.join(dir, "json"), (n) => /\.(pdf|zip|png)$/.test(n));
    expect(copied).toContain(path.join("topic-01", "unit-1", "talk-1-intro", "introduction.pdf"));
    expect(copied).toContain(path.join("topic-02", "archive", "archive.zip"));
  });

  it("exits 1 without writing anything when course.md is absent", async () => {
    const dir = courseOf({ "topic-01/topic.md": "# A topic\n" });

    const code = await buildJson(dir);

    expect(code).toBe(1);
    expect(fs.existsSync(path.join(dir, "json"))).toBe(false);
  });
});

/** Why: a contract nothing checks is a comment. This is the test that makes course/types/ real. */
describe("0008: When the target folder holds a valid course, tutors shall write a tutors.json that conforms to the published schema.", () => {
  for (const course of ["minimal-course", "demo-course"]) {
    it(`writes a conforming document for ${course}`, async () => {
      const dir = tempCopyOf(course);
      await buildJson(dir);

      const document: unknown = JSON.parse(fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8"));

      expect(validator(document), JSON.stringify(validator.errors?.slice(0, 5), null, 2)).toBe(true);
    });
  }

  it("rejects a document carrying a field the contract does not declare", () => {
    // The schema is strict for learning objects, so this is what a generator change that
    // silently adds a field looks like from the contract's side. Without
    // unevaluatedProperties: false the next assertion passes and the gate is decorative.
    const document = {
      type: "course",
      route: "/",
      id: "x",
      title: "x",
      summary: "",
      contentMd: "",
      frontMatter: {},
      img: "",
      imgFile: "",
      video: "",
      videoids: { videoid: "", videoIds: [] },
      hide: false,
      authLevel: 0,
      los: [],
      somethingNew: true
    };

    expect(validator(document)).toBe(false);
  });
});

/**
 * Why: `buildWebsite` decorates the course on the way to HTML — courseId, courseUrl, the
 * indexes, the walls. Those are one reader's needs, and writing them into the file would make
 * the contract the property of that reader. This is the single most important line in
 * `buildJson`, and it is the absence of a line.
 */
describe("0009: When tutors writes tutors.json, tutors shall write the course as it stands before any reader decorates it.", () => {
  let document: Record<string, unknown>;

  beforeAll(async () => {
    const dir = tempCopyOf("minimal-course");
    await buildJson(dir);
    document = JSON.parse(fs.readFileSync(path.join(dir, "json", "tutors.json"), "utf8"));
  });

  it("carries no field that decoration adds", () => {
    for (const added of ["courseId", "courseUrl", "isPortfolio", "walls", "loIndex", "topicIndex"]) {
      expect(document, `${added} is added by decorateCourseTree and does not belong in the file`).not.toHaveProperty(added);
    }
  });

  it("carries the fields the format reads from the folder", () => {
    expect(document.type).toBe("course");
    expect(document.route).toBe("/");
    expect(document.title).toBe("Minimal Course");
  });

  it("leaves the course url unresolved, for whoever publishes it to fill in", () => {
    expect(document.img).toContain("{{COURSEURL}}");
  });
});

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
