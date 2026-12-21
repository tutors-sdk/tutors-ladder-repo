/**
 * The quiz format: parse what the reader shows, and say what it would drop.
 *
 * Lifted from the mono-repo's `@tutors/course-rules/quiz`, which owns the format: the reader shows
 * quizzes with this parser, and `tutors validate` reports V013 and V014 with this diagnosis.
 * Trimmed: the writer Tutors Studio's quiz designer uses (Studio is not on the ladder).
 *
 * @module
 */
export { extractQuizBlock } from "./content.ts";
export type { QuizDiagnosis } from "./diagnose.ts";
export { diagnoseQuiz } from "./diagnose.ts";
export type { QuestionProblem } from "./parser.ts";
export { parseQuizMarkdown } from "./parser.ts";
export type { ParsedQuiz, QuestionType, QuizContent, QuizQuestion } from "./types.ts";
