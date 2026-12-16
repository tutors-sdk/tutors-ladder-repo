import type { LoRecord } from "@tutors/community";
interface Props {
    los: LoRecord[];
    emptyMessage: string;
}
declare const ConnectLatestLosCards: import("svelte").Component<Props, {}, "">;
type ConnectLatestLosCards = ReturnType<typeof ConnectLatestLosCards>;
export default ConnectLatestLosCards;
