import type { Podcast } from "@tutors/tutors-model-lib";
interface Props {
    lo: Podcast;
    hideSummary?: boolean;
}
declare const Podcast: import("svelte").Component<Props, {}, "">;
type Podcast = ReturnType<typeof Podcast>;
export default Podcast;
