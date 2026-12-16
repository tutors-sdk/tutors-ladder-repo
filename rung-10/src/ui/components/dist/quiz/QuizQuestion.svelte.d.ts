import type { QuestionType } from "@tutors/quiz";
interface Props {
    questionIndex: number;
    text: string;
    options: string[];
    questionType: QuestionType;
    selectedIndex: number | null;
    disabled: boolean;
    showCorrect: boolean;
    correctIndex?: number;
    onselect?: (index: number) => void;
}
declare const QuizQuestion: import("svelte").Component<Props, {}, "">;
type QuizQuestion = ReturnType<typeof QuizQuestion>;
export default QuizQuestion;
