declare const Card: import("svelte").Component<{
    cardDetails: any;
    cardLayout: any;
    children: any;
    locked?: boolean;
    lecturer?: boolean;
    onUnlock: any;
}, {}, "">;
type Card = ReturnType<typeof Card>;
export default Card;
