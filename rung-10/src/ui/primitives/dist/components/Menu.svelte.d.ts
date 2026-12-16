declare const Menu: import("svelte").Component<{
    menuSelector: any;
    menuContent: any;
    ariaLabel?: string;
    title?: string;
    width?: string;
    open?: boolean;
}, {}, "open">;
type Menu = ReturnType<typeof Menu>;
export default Menu;
