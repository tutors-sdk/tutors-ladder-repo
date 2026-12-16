import type { NotebookCell } from "@tutors/tutors-model-lib";
interface Props {
    cell: NotebookCell;
    index: number;
    revealed: boolean;
    onToggleOutput: () => void;
}
declare const NotebookCodeCell: import("svelte").Component<Props, {}, "">;
type NotebookCodeCell = ReturnType<typeof NotebookCodeCell>;
export default NotebookCodeCell;
