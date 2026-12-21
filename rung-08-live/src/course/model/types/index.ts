/**
 * The model's own types. Note what is NOT re-exported here: `@tutors/types`.
 *
 * The first run of `tools/api-surface.ts` reported 85 exports from `@tutors/model`, most of
 * them the whole of `@tutors/types` passing through. A package that re-exports its
 * dependency makes that dependency's surface its own: every consumer can now reach the
 * vocabulary two ways, both of them supported for ever, and the boundary the package split
 * just created is undone by a single `export *`.
 *
 * So consumers import the vocabulary from where it lives. `resource-builder.ts` takes
 * `assetTypes` from `@tutors/types` and `Course` from here, and the two lines say exactly
 * what it depends on.
 */
export * from "./icon-types.ts";
export * from "./calendar-types.ts";
export * from "./learning-objects.ts";
// Rung 7: who is reading, as the account knows them.
export * from "./tutors-id-types.ts";
