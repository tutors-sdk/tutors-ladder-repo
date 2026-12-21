/**
 * The tutors.json file: what `tutors build` writes, and what anything downstream reads.
 *
 * This is **the file on disk**, which is not the same thing as the `Course` object in
 * `course/model/`. `decorateCourseTree` adds courseId, courseUrl, the indexes and the walls
 * *after* the file is read, so those fields are not in here. Confusing the two is the first
 * mistake everybody makes: the model is what a course is in memory, this is what a course is
 * on disk, and the second is the one other programs depend on.
 *
 * Plain data only — this file imports exactly one thing, a list of type names, and nothing
 * else in the repository. A contract that drags dependencies behind it is not a contract.
 *
 * The schema is **strict for learning objects** (`unevaluatedProperties: false`), so a change
 * in the generator that adds, drops or renames a field fails the contract test until this file
 * says so. Author-written YAML and front matter stay open on purpose: those are the author's,
 * not ours, and we do not get to tell them what keys to use.
 */
import { simpleTypes } from "../model/types/type-utils.ts";

/** Video ids read from a learning object's `videoid` file. */
export type TutorsJsonVideoIds = {
  videoid: string;
  videoIds: { service: string; id: string; url?: string; externalUrl?: string }[];
};

/** A lab step: one per numbered markdown file in a `book-` folder. */
export type TutorsJsonStep = {
  type: "step";
  id: string;
  title: string;
  shortTitle: string;
  contentMd: string;
  route: string;
};

/** The fields every learning object in tutors.json carries, whatever its kind. */
export type TutorsJsonLoBase = {
  type: string;
  id: string;
  title: string;
  summary: string;
  contentMd: string;
  frontMatter: Record<string, unknown>;
  route: string;
  img: string;
  imgFile: string;
  video: string;
  videoids: TutorsJsonVideoIds;
  hide: boolean;
  authLevel: number;
};

/** A learning object below the course, with the fields its own kind adds. */
export type TutorsJsonLo = TutorsJsonLoBase & {
  los?: (TutorsJsonLo | TutorsJsonStep)[];
  pdf?: string;
  pdfFile?: string;
  archiveFile?: string;
  episode?: { service: string; id: string };
};

/** The root of tutors.json. */
export type TutorsJsonCourse = TutorsJsonLoBase & {
  type: "course";
  route: "/";
  los: TutorsJsonLo[];
  properties?: Record<string, unknown>;
  calendar?: Record<string, unknown>;
  enrollment?: Record<string, unknown>;
};

const string = { type: "string" } as const;
const openObject = { type: "object" } as const;
const stringFields = (...names: string[]) => Object.fromEntries(names.map((name) => [name, string]));

/**
 * The kinds that may appear below the course. `quiz`, `notebook` and `whiteboard` are in
 * `simpleTypes` — the vocabulary is complete — but this rung's generator cannot produce them,
 * so the contract does not claim they can appear. Listing a kind you cannot write is a promise
 * you cannot keep.
 */
const RUNG_2_TYPES = simpleTypes.filter((type) => !["quiz", "notebook", "whiteboard"].includes(type));
const CHILD_TYPES = [...RUNG_2_TYPES, "unit", "side", "topic"] as const;

/** JSON Schema (draft 2020-12) for tutors.json, exactly as this rung's generator writes it. */
export const TUTORS_JSON_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "urn:tutors:tutors-json",
  title: "tutors.json",
  description: "A Tutors course as written by the tutors generator, before a reader decorates it.",
  $ref: "#/$defs/course",
  $defs: {
    videoIds: {
      type: "object",
      required: ["videoid", "videoIds"],
      additionalProperties: false,
      properties: {
        videoid: string,
        videoIds: {
          type: "array",
          items: {
            type: "object",
            required: ["service", "id"],
            additionalProperties: false,
            properties: stringFields("service", "id", "url", "externalUrl")
          }
        }
      }
    },
    loBase: {
      type: "object",
      required: ["type", "id", "title", "summary", "contentMd", "frontMatter", "route", "img", "imgFile", "video", "videoids", "hide", "authLevel"],
      properties: {
        ...stringFields("type", "id", "title", "summary", "contentMd", "route", "img", "imgFile", "video"),
        frontMatter: openObject,
        videoids: { $ref: "#/$defs/videoIds" },
        hide: { type: "boolean" },
        authLevel: { type: "number" }
      }
    },
    step: {
      type: "object",
      required: ["type", "id", "title", "shortTitle", "contentMd", "route"],
      additionalProperties: false,
      properties: { type: { const: "step" }, ...stringFields("id", "title", "shortTitle", "contentMd", "route") }
    },
    lo: {
      allOf: [
        { $ref: "#/$defs/loBase" },
        { properties: { type: { enum: CHILD_TYPES } } },
        {
          if: { properties: { type: { enum: ["topic", "unit", "side"] } } },
          then: { required: ["los"], properties: { los: { type: "array", items: { $ref: "#/$defs/lo" } } } }
        },
        {
          if: { properties: { type: { const: "lab" } } },
          then: { required: ["los"], properties: { los: { type: "array", items: { $ref: "#/$defs/step" } }, ...stringFields("pdf", "pdfFile") } }
        },
        {
          if: { properties: { type: { enum: ["talk", "paneltalk", "tutorial"] } } },
          then: { required: ["pdf", "pdfFile"], properties: stringFields("pdf", "pdfFile") }
        },
        {
          if: { properties: { type: { const: "archive" } } },
          then: { required: ["archiveFile"], properties: stringFields("archiveFile") }
        },
        {
          if: { properties: { type: { const: "podcast" } } },
          then: {
            required: ["episode"],
            properties: { episode: { type: "object", required: ["service", "id"], additionalProperties: false, properties: stringFields("service", "id") } }
          }
        }
      ],
      unevaluatedProperties: false
    },
    course: {
      allOf: [{ $ref: "#/$defs/loBase" }],
      required: ["los"],
      properties: {
        type: { const: "course" },
        route: { const: "/" },
        los: { type: "array", items: { $ref: "#/$defs/lo" } },
        properties: openObject,
        calendar: openObject,
        enrollment: openObject
      },
      unevaluatedProperties: false
    }
  }
} as const;

/** The exact bytes of `tutors-json.schema.json`. The contract test compares the file to this. */
export const schemaText = (): string => `${JSON.stringify(TUTORS_JSON_SCHEMA, null, 2)}\n`;
