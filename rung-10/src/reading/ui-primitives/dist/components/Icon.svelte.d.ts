import Icon from "@iconify/svelte";
import "../_safelist.svelte";
interface Props {
    type?: string;
    icon?: string;
    color?: string;
    link?: string;
    target?: string;
    width?: string;
    height?: string;
    tip?: string;
    text?: string;
    ariaLabel?: string;
}
declare const Icon: import("svelte").Component<Props, {}, "tip">;
type Icon = ReturnType<typeof Icon>;
export default Icon;
