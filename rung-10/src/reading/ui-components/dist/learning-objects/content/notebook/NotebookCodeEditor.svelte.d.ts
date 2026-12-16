import "./notebook-styles.css";
interface Props {
    source: string;
    language?: string;
}
declare const NotebookCodeEditor: import("svelte").Component<Props, {}, "">;
type NotebookCodeEditor = ReturnType<typeof NotebookCodeEditor>;
export default NotebookCodeEditor;
