/**
 * `@tutors/quiz` — scoring a quiz, and the quiz format re-exported from where it lives.
 *
 * The format (what a `quiz` fence means) belongs to `@tutors/rules/quiz`, because `tutors validate`
 * must read a quiz exactly as the reader shows it: one parser, two readers. This package adds the one
 * thing only the reader does with a quiz, which is to score it.
 *
 * Lifted from the mono-repo's `packages/svelte/quiz`, unchanged but for the package names.
 */
export { extractQuizBlock, parseQuizMarkdown } from "@tutors/rules/quiz";
export { isQuizComplete, scoreQuiz } from "./services/quiz-score.ts";
export type { QuizAnswers } from "./services/quiz-score.ts";
export type { ParsedQuiz, QuestionType, QuizContent, QuizQuestion, QuizScore } from "./types.ts";
