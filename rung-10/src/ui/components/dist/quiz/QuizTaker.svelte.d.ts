import { type ParsedQuiz } from "@tutors/quiz";
interface Props {
    quiz: ParsedQuiz;
    /** Shown when the quiz block declares no title of its own. */
    fallbackTitle: string;
}
declare const QuizTaker: import("svelte").Component<Props, {}, "">;
type QuizTaker = ReturnType<typeof QuizTaker>;
export default QuizTaker;
