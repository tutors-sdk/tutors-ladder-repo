---
icon:
  type: mdi:code-json
  color: f59e0b
---

# Data contracts and schemas

A data contract is a written statement of the shape of data one program produces and others consume; a schema is that statement in a form a machine can check.

## Producers and consumers

When one program writes data and another reads it, the two are coupled through the data's shape, whether anyone wrote that shape down or not. If the only description is the producer's code, every consumer has to read that code, guess, and hope it does not change. A **data contract** makes the shape explicit and gives it an owner. On rung 2 the producer is `tutors build` and the data is `tutors.json`; the consumers are any reader, script or tool that opens the file. Rung 4 brings the first real one.

## What a schema is

A **schema** is the contract written so a program can check a document against it. **JSON Schema** is the common choice for JSON: a schema is itself a JSON document that says which properties an object has, which are required, what type each holds, and which values are allowed. A validator such as Ajv, which rung 2's tests use, takes a schema and a document and reports where they disagree.

Rung 2's schema is in `src/course/types/tutors-json.schema.json` and uses the 2020-12 version of the standard. A few of its features carry most of the meaning:

- `required` lists the fields every learning object must have.
- `enum` limits `type` to the kinds the generator can write. `quiz`, `notebook` and `whiteboard` are left out, because listing a kind you cannot produce is a promise you cannot keep.
- `if` and `then` add fields by kind: a talk must have `pdf` and `pdfFile`, an archive must have `archiveFile`.
- `unevaluatedProperties: false` rejects any field the schema did not mention.

## Strict where we write, open where the author writes

The last point is a choice every contract makes. A **closed** schema rejects unknown fields, so a producer cannot add or rename a field without the contract changing too. An **open** schema accepts them, so consumers must ignore what they do not understand. Rung 2 uses both: learning objects are closed, because their fields are the generator's to decide; `frontMatter` and `properties` are open, because those keys are the author's, and a contract that told a lecturer which keys to use in their own YAML would break on the first course that used a new one.

## One truth, two forms

A contract often has to exist in more than one form. Rung 2 needs TypeScript types, so the compiler checks the program against the contract, and plain JSON Schema, so a tool in Python or Go can read it. Two hand-maintained copies will drift. The rung's answer is **generate, commit, gate**: `tutors-json.ts` holds both side by side, `pnpm generate:schema` writes the JSON file, the file is committed so changes appear in review, and `tests/contract/schema.test.ts` fails if the committed file is stale. Other tools reach the same end from the other direction, generating types from a schema, or both from an interface definition, as Protocol Buffers and OpenAPI do.

## A schema is not the whole contract

A schema checks shape. It cannot say that a `route` must match the folder it came from, or that a course which built yesterday must still build today. Those promises need tests (requirement 0009 checks for fields that must be absent) and a versioning policy, which the third note in this topic covers.

## Read further

- *JSON Schema*, the specification and the guide *Understanding JSON Schema*, both at json-schema.org.
- Martin Kleppmann, *Designing Data-Intensive Applications* (O'Reilly, 2017), chapter 4, "Encoding and Evolution".
- The Ajv documentation, at ajv.js.org.
