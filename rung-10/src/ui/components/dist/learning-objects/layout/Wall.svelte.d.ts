import type { Lo } from "@tutors/tutors-model-lib";
interface Props {
    los: Lo[];
    type: string;
}
declare const Wall: import("svelte").Component<Props, {}, "">;
type Wall = ReturnType<typeof Wall>;
export default Wall;
