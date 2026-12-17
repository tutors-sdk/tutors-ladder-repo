/**
 * A notebook, fuzzed. `tutors build` reads a notebook learning object's `.ipynb` and writes its cells
 * into tutors.json, where the reader lays them out (Rule 0057). Jupyter writes the file, but a
 * lecturer can open it in anything; these properties give the builder notebooks it has never seen.
 *
 * Each case is a small course written to a temporary folder and read by `parseCourse`, the same
 * call `tutors build` makes.
 */
import fc from "fast-check";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { parseCourse } from "@tutors/gen";
import type { Composite, Notebook } from "@tutors/model";

const work = mkdtempSync(join(tmpdir(), "tutors-notebook-fuzz-"));
afterAll(() => rmSync(work, { recursive: true, force: true }));

let count = 0;
/** The notebook learning object `tutors build` makes of a course holding this .ipynb file. */
function build(ipynb: string): Notebook {
  const course = join(work, `course-${++count}`);
  mkdirSync(join(course, "topic-01", "notebook-1"), { recursive: true });
  writeFileSync(join(course, "course.md"), "# A course\n\nA course holding one notebook.\n");
  writeFileSync(join(course, "topic-01", "topic.md"), "# A topic\n");
  writeFileSync(join(course, "topic-01", "notebook-1", "notebook.md"), "# A notebook\n");
  writeFileSync(join(course, "topic-01", "notebook-1", "cells.ipynb"), ipynb);
  const [built] = parseCourse(course, true);
  const topic = (built as Composite).los[0] as Composite;
  return topic.los.find((lo) => lo.type === "notebook") as Notebook;
}

/** nbformat writes a cell's source and an output's text either as one string or as a list of lines. */
const text = fc.oneof(fc.string(), fc.array(fc.string(), { maxLength: 4 }));
const joined = (value: string | string[]) => (Array.isArray(value) ? value.join("") : value);

const output = fc.oneof(
  fc.record({ output_type: fc.constant("stream"), name: fc.constantFrom("stdout", "stderr"), text }),
  fc.record({ output_type: fc.constant("execute_result"), execution_count: fc.integer({ min: 1, max: 99 }), data: fc.dictionary(fc.constantFrom("text/plain", "text/html", "image/png"), text) }),
  fc.record({ output_type: fc.constant("display_data"), data: fc.dictionary(fc.constantFrom("text/plain", "text/html"), text) }),
  fc.record({ output_type: fc.constant("error"), ename: fc.string(), evalue: fc.string(), traceback: fc.array(fc.string(), { maxLength: 3 }) })
);

const cell = fc.oneof(
  fc.record({ cell_type: fc.constant("markdown"), metadata: fc.constant({}), source: text }, { requiredKeys: ["cell_type", "source"] }),
  fc.record(
    {
      cell_type: fc.constant("code"),
      execution_count: fc.option(fc.integer({ min: 1, max: 99 }), { nil: null }),
      id: fc.stringMatching(/^[a-z0-9-]{1,12}$/),
      metadata: fc.oneof(fc.constant({}), fc.record({ tags: fc.subarray(["exercise", "solution", "hide"]) })),
      outputs: fc.array(output, { maxLength: 3 }),
      source: text
    },
    { requiredKeys: ["cell_type", "source", "outputs"] }
  ),
  fc.record({ cell_type: fc.constant("raw"), metadata: fc.constant({}), source: text }, { requiredKeys: ["cell_type", "source"] })
);

const notebook = fc.record({
  cells: fc.array(cell, { maxLength: 8 }),
  metadata: fc.record({ kernelspec: fc.record({ display_name: fc.constantFrom("Python 3", "Deno"), language: fc.constantFrom("python", "typescript") }) }, { requiredKeys: [] }),
  nbformat: fc.constant(4),
  nbformat_minor: fc.constant(5)
});

describe("a notebook in tutors.json (fuzzed)", () => {
  it("carries every cell of a well-formed notebook, in order, with its source, outputs and tags", () => {
    fc.assert(
      fc.property(notebook, (nb) => {
        const built = build(JSON.stringify(nb));
        expect(built.kernelLanguage).toBe(nb.metadata.kernelspec?.language ?? "python");
        expect(built.cells.map((c) => [c.cellType, c.source])).toEqual(nb.cells.map((c) => [c.cell_type, joined(c.source)]));
        built.cells.forEach((c, i) => {
          const written = nb.cells[i] as { id?: string; execution_count?: number | null; metadata?: object; outputs?: { output_type: string; text?: string | string[] }[] };
          expect(c.id).toBe(written.id || `cell-${i}`);
          expect(c.executionCount).toBe(written.execution_count ?? null);
          expect(c.metadata).toEqual(written.metadata ?? {});
          expect(c.outputs.map((o) => [o.outputType, o.text])).toEqual(
            (written.outputs ?? []).map((o) => [o.output_type, o.text === undefined || o.text === "" ? undefined : joined(o.text)])
          );
        });
      }),
      { numRuns: 50 }
    );
  });
});

/**
 * Known finding (reports/suite-health-known-findings.txt): the builder reads the file with
 * `JSON.parse` and walks it unguarded, so an `.ipynb` that is not a notebook (a JSON `null`,
 * `cells` that is not a list, a file cut short) throws, and `tutors build` stops for the whole course.
 * `tutors validate` does not look inside notebooks. This states what should happen; see quiz.fuzz.test.ts
 * for what `.fails` means here.
 */
describe("a notebook in tutors.json: known findings", () => {
  it.fails("builds the rest of the course when a notebook's file is not a notebook", () => {
    const notNotebooks = fc.oneof(
      fc.json().map((json) => (json.trimStart().startsWith("{") ? "null" : json)),
      fc.constantFrom('{"cells": 7}', '{"cells": [{"outputs": "none"}]}', '{"cells": [', "")
    );
    fc.assert(
      fc.property(notNotebooks, (ipynb) => {
        expect(() => build(ipynb)).not.toThrow();
      }),
      { numRuns: 50 }
    );
  });
});
