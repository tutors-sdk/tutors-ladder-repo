import { type ParsedQuiz, type QuizAnswers } from "@tutors/quiz";
interface Props {
    quiz: ParsedQuiz;
    /** Question id to the index of the option the student chose. */
    answers: QuizAnswers;
}
declare const QuizResults: import("svelte").Component<Props, {}, "">;
type QuizResults = ReturnType<typeof QuizResults>;
export default QuizResults;
