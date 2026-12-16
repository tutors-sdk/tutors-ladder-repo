import type { Snippet } from "svelte";
type $$ComponentProps = {
    showConnect?: boolean;
    title?: string;
    titleHref?: string;
    navigation?: Snippet;
    current?: string;
};
declare const MainNavigator: import("svelte").Component<$$ComponentProps, {}, "">;
type MainNavigator = ReturnType<typeof MainNavigator>;
export default MainNavigator;
