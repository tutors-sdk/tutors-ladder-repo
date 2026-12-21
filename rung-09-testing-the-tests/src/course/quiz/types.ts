/**
 * Quiz data model. The format types (questions, parsed quiz, content split) belong to
 * @tutors/rules (`./quiz`), which owns the quiz format; this package adds scoring.
 */

export type { ParsedQuiz, QuestionType, QuizContent, QuizQuestion } from "@tutors/rules/quiz";

export interface QuizScore {
  correct: number;
  total: number;
  /** `correct` as a whole-number percentage of `total`; 0 for an empty quiz. */
  percentage: number;
}
