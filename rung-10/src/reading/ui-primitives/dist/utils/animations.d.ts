import { cubicOut } from "svelte/easing";
export declare const scaleTransition: {
    readonly duration: number;
    readonly start: 1 | 0.4;
    easing: typeof cubicOut;
};
export declare const slideFromRight: {
    readonly in: {
        x: number;
        duration: number;
        delay: number;
    };
    readonly out: {
        x: number;
        duration: number;
    };
};
