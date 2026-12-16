/**
 * The published shape of tutors.json.
 *
 * Two artefacts, one source: the TypeScript types and the JSON Schema are written together in
 * `tutors-json.ts`, and `tutors-json.schema.json` is generated from it by
 * `pnpm generate:schema`. The generated file is committed, because consumers outside this
 * repository read plain JSON Schema and cannot import TypeScript — and a contract test fails
 * when the two drift apart.
 *
 * That is the pattern worth taking away: generate what you must duplicate, commit the
 * generated thing so it is reviewable in a diff, and gate the drift.
 */
export { TUTORS_JSON_SCHEMA, schemaText } from "./tutors-json.ts";
export type { TutorsJsonCourse, TutorsJsonLo, TutorsJsonLoBase, TutorsJsonStep, TutorsJsonVideoIds } from "./tutors-json.ts";
