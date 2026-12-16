import type { NotebookCell as NotebookCellType } from "@tutors/tutors-model-lib";
import type { NotebookService } from "@tutors/course/course";
interface Props {
    cell: NotebookCellType;
    index: number;
    notebook: NotebookService;
    isActive: boolean;
    outputRevealed: boolean;
    solutionRevealed: boolean;
    onToggleOutput: () => void;
    onToggleSolution: () => void;
    onClick: () => void;
    kernelLanguage?: string;
}
declare const NotebookCell: import("svelte").Component<Props, {}, "">;
type NotebookCell = ReturnType<typeof NotebookCell>;
export default NotebookCell;
