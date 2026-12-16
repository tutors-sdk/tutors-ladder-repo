import type { Talk } from "@tutors/tutors-model-lib";
interface Props {
    lo: Talk;
    orientation?: "landscape" | "portrait";
}
declare const TalkClient: import("svelte").Component<Props, {}, "">;
type TalkClient = ReturnType<typeof TalkClient>;
export default TalkClient;
