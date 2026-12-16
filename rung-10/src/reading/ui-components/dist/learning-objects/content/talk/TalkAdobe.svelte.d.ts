import type { Talk } from "@tutors/tutors-model-lib";
interface Props {
    lo: Talk;
    orientation?: "landscape" | "portrait";
}
declare const TalkAdobe: import("svelte").Component<Props, {}, "">;
type TalkAdobe = ReturnType<typeof TalkAdobe>;
export default TalkAdobe;
