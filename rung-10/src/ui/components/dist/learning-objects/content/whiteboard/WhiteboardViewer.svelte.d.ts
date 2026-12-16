import type { Whiteboard } from "@tutors/tutors-model-lib";
interface Props {
    lo: Whiteboard;
}
declare const WhiteboardViewer: import("svelte").Component<Props, {}, "">;
type WhiteboardViewer = ReturnType<typeof WhiteboardViewer>;
export default WhiteboardViewer;
