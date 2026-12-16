import type { Lo } from "@tutors/tutors-model-lib";
interface Props {
    lo: Lo;
    autoplay?: boolean;
}
declare const Video: import("svelte").Component<Props, {}, "lo">;
type Video = ReturnType<typeof Video>;
export default Video;
