import type { Lo } from "@tutors/tutors-model-lib";
type $$ComponentProps = {
    lo: Pick<Lo, "img" | "icon" | "title" | "type">;
    miniImage?: boolean;
};
declare const Image: import("svelte").Component<$$ComponentProps, {}, "">;
type Image = ReturnType<typeof Image>;
export default Image;
