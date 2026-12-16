import type { NotebookCell } from "@tutors/tutors-model-lib";
interface Props {
    cell: NotebookCell;
    kernelLanguage?: string;
}
declare const NotebookExerciseCell: import("svelte").Component<Props, {}, "">;
type NotebookExerciseCell = ReturnType<typeof NotebookExerciseCell>;
export default NotebookExerciseCell;
