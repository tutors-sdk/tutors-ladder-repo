import type { Lo } from "@tutors/tutors-model-lib";
type $$ComponentProps = {
    lo: Lo;
    expandAll?: boolean;
    isVisible: (child: Lo) => boolean;
};
declare const LoContextTreeView: import("svelte").Component<$$ComponentProps, {}, "">;
type LoContextTreeView = ReturnType<typeof LoContextTreeView>;
export default LoContextTreeView;
