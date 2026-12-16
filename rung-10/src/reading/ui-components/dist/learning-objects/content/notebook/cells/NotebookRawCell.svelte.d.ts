import type { NotebookCell } from "@tutors/tutors-model-lib";
interface Props {
    cell: NotebookCell;
}
declare const NotebookRawCell: import("svelte").Component<Props, {}, "">;
type NotebookRawCell = ReturnType<typeof NotebookRawCell>;
export default NotebookRawCell;
