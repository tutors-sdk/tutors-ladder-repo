/**
 * The quiz format, fuzzed. A lecturer writes a quiz by hand, in a fenced `quiz` block, and two
 * programs read it: the reader shows it and `tutors validate` reports what the reader would drop
 * (V013, V014). Rules 0055 and 0056 check one quiz; these check the parser and the scorer against
 * every quiz fast-check can write, and the parser against text that is not a quiz at all.
 *
 * Seeded (tests/fuzz/setup.ts): a failure prints the seed and the path that reproduce it.
 */
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { diagnoseQuiz, parseQuizMarkdown, type ParsedQuiz } from "@tutors/rules/quiz";
import { isQuizComplete, scoreQuiz } from "@tutors/quiz";

/** One line of question or option text: words, never a field name, a separator, a fence or quotes at its ends. */
const word = fc.stringMatching(/^[A-Za-z0-9][A-Za-z0-9 ,.?()+=<>*/-]{0,30}[A-Za-z0-9?)]$/).filter((text) => !/^(title|time_limit|question|text|type|options|correct)$/i.test(text.split(":")[0]));

type Fault = "none" | "no-text" | "too-few-options" | "no-answer" | "answer-out-of-range" | "answer-not-true-false";

interface Written {
  type: "multiple-choice" | "true-false";
  text: string;
  options: readonly string[];
  correct: number;
  fault: Fault;
}

const multipleChoice = fc.record({
  type: fc.constant("multiple-choice" as const),
  text: word,
  options: fc.uniqueArray(word, { minLength: 2, maxLength: 6 }),
  correct: fc.nat(),
  fault: fc.constantFrom<Fault>("none", "none", "none", "no-text", "too-few-options", "no-answer", "answer-out-of-range")
}).map((q) => ({ ...q, correct: q.correct % q.options.length }));

const trueFalse = fc.record({
  type: fc.constant("true-false" as const),
  text: word,
  options: fc.constant(["True", "False"]),
  correct: fc.integer({ min: 0, max: 1 }),
  fault: fc.constantFrom<Fault>("none", "none", "no-text", "no-answer", "answer-not-true-false")
});

/** A question section as a lecturer writes it, broken in the way its fault says. */
function section(q: Written): string {
  const lines: string[] = [];
  if (q.fault !== "no-text") lines.push(`question: ${q.text}`);
  if (q.type === "true-false") {
    lines.push("type: true-false");
    if (q.fault === "answer-not-true-false") lines.push("correct: maybe");
    else if (q.fault !== "no-answer") lines.push(`correct: ${q.correct === 0 ? "true" : "false"}`);
    return lines.join("\n");
  }
  lines.push("options:");
  const options = q.fault === "too-few-options" ? q.options.slice(0, 1) : q.options;
  lines.push(...options.map((option) => `  - ${option}`));
  if (q.fault === "answer-out-of-range") lines.push(`correct: ${options.length}`);
  else if (q.fault !== "no-answer") lines.push(`correct: ${q.correct}`);
  return lines.join("\n");
}

/**
 * A quiz with every kind of fault. One is left out: with no header, a first section with no question
 * text *is* the header, by the format's own definition, so it is not a question to drop. What
 * tutors validate says about such a section is the known finding at the end of this file.
 */
const quiz = fc
  .record({
    title: fc.option(word, { nil: null }),
    timeLimit: fc.option(fc.integer({ min: 1, max: 600 }), { nil: null }),
    questions: fc.array(fc.oneof(multipleChoice, trueFalse), { minLength: 1, maxLength: 8 })
  })
  .filter((q) => q.title !== null || q.timeLimit !== null || q.questions[0].fault !== "no-text");

function body(q: { title: string | null; timeLimit: number | null; questions: Written[] }): string {
  const header = [q.title !== null ? `title: ${q.title}` : "", q.timeLimit !== null ? `time_limit: ${q.timeLimit}` : ""].filter(Boolean).join("\n");
  return [header, ...q.questions.map(section)].filter(Boolean).join("\n---\n");
}

describe("the quiz format (fuzzed)", () => {
  it("keeps exactly the well-formed questions, in order, with their text, options and answer", () => {
    fc.assert(
      fc.property(quiz, (q) => {
        const parsed = parseQuizMarkdown(body(q));
        const kept = q.questions.filter((question) => question.fault === "none");
        if (kept.length === 0) {
          expect(parsed).toBeNull();
          return;
        }
        expect(parsed?.title).toBe(q.title);
        expect(parsed?.timeLimit).toBe(q.timeLimit);
        expect(parsed?.questions).toEqual(kept.map((question, i) => ({ id: `q${i + 1}`, type: question.type, text: question.text, options: question.options, correctIndex: question.correct })));
      })
    );
  });

  it("is read by tutors validate exactly as the reader reads it: each dropped question named, with why", () => {
    fc.assert(
      fc.property(quiz, (q) => {
        const diagnosed = diagnoseQuiz(`# Quiz\n\n\`\`\`quiz\n${body(q)}\n\`\`\`\n`).filter((d) => d.kind === "question");
        const expected = q.questions.flatMap((question, i) => (question.fault === "none" ? [] : [{ number: i + 1, problem: question.fault }]));
        expect(diagnosed.map((d) => ({ number: d.number, problem: d.problem }))).toEqual(expected);
      })
    );
  });

  it("reads a quiz saved with Windows line endings as the same quiz", () => {
    fc.assert(
      fc.property(quiz, (q) => {
        expect(parseQuizMarkdown(body(q).replaceAll("\n", "\r\n"))).toEqual(parseQuizMarkdown(body(q)));
      })
    );
  });

  it("never throws on text that is not a quiz, and anything it returns is a quiz a student can answer", () => {
    const lines = fc.array(fc.oneof(fc.string(), fc.constantFrom("---", "```", "~~~", "options:", "correct: 1", "question: x", "type: true-false", "  - y", "- z")), { maxLength: 30 });
    fc.assert(
      fc.property(lines, (text) => {
        const parsed = parseQuizMarkdown(text.join("\n"));
        if (parsed === null) return;
        expect(parsed.questions.length).toBeGreaterThan(0);
        parsed.questions.forEach((question, i) => {
          expect(question.id).toBe(`q${i + 1}`);
          expect(question.options.length).toBeGreaterThanOrEqual(2);
          expect(question.correctIndex).toBeGreaterThanOrEqual(0);
          expect(question.correctIndex).toBeLessThan(question.options.length);
        });
      })
    );
  });
});

describe("scoring a quiz (fuzzed)", () => {
  const answered = quiz
    .map((q) => parseQuizMarkdown(body({ ...q, questions: q.questions.map((question) => ({ ...question, fault: "none" as const })) })) as ParsedQuiz)
    .chain((parsed) =>
      fc.tuple(
        fc.constant(parsed),
        fc.array(fc.option(fc.integer({ min: -1, max: 6 }), { nil: undefined }), { minLength: parsed.questions.length, maxLength: parsed.questions.length })
      )
    );

  it("counts an answer right only when it is the correct option, and every unanswered question as wrong", () => {
    fc.assert(
      fc.property(answered, ([parsed, choices]) => {
        const answers = Object.fromEntries(parsed.questions.flatMap((question, i) => (choices[i] === undefined ? [] : [[question.id, choices[i]]])));
        const right = parsed.questions.filter((question, i) => choices[i] === question.correctIndex).length;
        const score = scoreQuiz(parsed, answers);
        expect(score).toEqual({ correct: right, total: parsed.questions.length, percentage: Math.round((100 * right) / parsed.questions.length) });
        expect(isQuizComplete(parsed, answers)).toBe(choices.every((choice) => choice !== undefined));
      })
    );
  });

  it("gives 100% for every right answer and 0% for an empty quiz", () => {
    fc.assert(
      fc.property(answered, ([parsed]) => {
        const all = Object.fromEntries(parsed.questions.map((question) => [question.id, question.correctIndex]));
        expect(scoreQuiz(parsed, all).percentage).toBe(100);
        expect(isQuizComplete(parsed, all)).toBe(true);
        expect(scoreQuiz({ ...parsed, questions: [] }, all)).toEqual({ correct: 0, total: 0, percentage: 0 });
      })
    );
  });
});

/**
 * Known finding (reports/suite-health-known-findings.txt): with no header, a first question written
 * without its `question:` line is read as the header. The reader drops it and its options without a
 * word, and tutors validate, which exists to name what the reader drops, names nothing. The ladder does
 * not change src/ (it is rung 8's), so this test states what should happen and is expected to fail until
 * the format's owner fixes it upstream; when it passes, `.fails` comes off and the line leaves the
 * known findings.
 */
describe("the quiz format: known findings", () => {
  it.fails("tutors validate names a first question that has options and an answer but no question text", () => {
    fc.assert(
      fc.property(multipleChoice, (question) => {
        const markdown = `\`\`\`quiz\n${section({ ...question, fault: "no-text" })}\n\`\`\`\n`;
        expect(diagnoseQuiz(markdown)).toContainEqual(expect.objectContaining({ kind: "question", number: 1, problem: "no-text" }));
      })
    );
  });
});
