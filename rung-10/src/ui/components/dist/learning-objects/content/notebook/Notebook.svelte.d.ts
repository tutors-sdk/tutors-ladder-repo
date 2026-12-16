import type { NotebookService } from "@tutors/course/course";
import "./notebook-styles.css";
interface Props {
    notebook: NotebookService;
}
declare const Notebook: import("svelte").Component<Props, {}, "">;
type Notebook = ReturnType<typeof Notebook>;
export default Notebook;
