declare const Sidebar: import("svelte").Component<{
    position?: string;
    presentation?: string;
    width?: string;
    menuSelector: any;
    sidebarContent: any;
    triggerClass?: string;
    ariaLabel?: string;
    title?: string;
    eyebrow?: string;
    description?: string;
    finalFocusEl?: any;
    open?: boolean;
}, {}, "open">;
type Sidebar = ReturnType<typeof Sidebar>;
export default Sidebar;
