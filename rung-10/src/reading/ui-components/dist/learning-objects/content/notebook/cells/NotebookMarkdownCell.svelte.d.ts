import type { NotebookCell } from "@tutors/tutors-model-lib";
interface Props {
    cell: NotebookCell;
}
declare const NotebookMarkdownCell: import("svelte").Component<Props, {}, "">;
type NotebookMarkdownCell = ReturnType<typeof NotebookMarkdownCell>;
export default NotebookMarkdownCell;
