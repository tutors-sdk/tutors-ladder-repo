import type { NotebookCell } from "@tutors/tutors-model-lib";
interface Props {
    cell: NotebookCell;
    index: number;
    solutionRevealed: boolean;
    outputRevealed: boolean;
    onToggleSolution: () => void;
    onToggleOutput: () => void;
}
declare const NotebookSolutionCell: import("svelte").Component<Props, {}, "">;
type NotebookSolutionCell = ReturnType<typeof NotebookSolutionCell>;
export default NotebookSolutionCell;
