/**
 * `@tutors/types` — the vocabulary, and the published shape of the file we write.
 *
 * This package exists because of a question the rung-3 split asked and rung 2 could not:
 * **what does the contract depend on?**
 *
 * On rung 2, `course/types/` read the list of learning-object kinds out of `course/model/`.
 * As folders that looked harmless. As packages it is a disaster: `@tutors/model` pulls
 * markdown-it, KaTeX and Shiki behind it, so anything that merely wanted to know the shape of
 * `tutors.json` — a validator in CI, a tool in another language, a build script — would be
 * installing a markdown renderer to find out.
 *
 * So the vocabulary moved down here, below the model, and this package depends on nothing at
 * all. `@tutors/rules` turned out to need only this too, and stopped depending on the model
 * entirely. Neither of those improvements was visible while they were folders.
 *
 * That is the argument for packaging, and it is not tidiness. **A folder boundary is a
 * suggestion; a package boundary has a dependency list, and a dependency list can be wrong
 * out loud.**
 */
export * from "./kinds.ts";
export * from "./media.ts";
export { TUTORS_JSON_SCHEMA, schemaText } from "./tutors-json.ts";
export type { TutorsJsonCourse, TutorsJsonLo, TutorsJsonLoBase, TutorsJsonNotebookCell, TutorsJsonNotebookOutput, TutorsJsonStep, TutorsJsonVideoIds } from "./tutors-json.ts";
