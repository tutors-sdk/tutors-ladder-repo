interface Row {
    label: string;
    values: Record<string, unknown> | null | undefined;
    total: unknown;
    median?: boolean;
}
type $$ComponentProps = {
    title: string;
    columns: {
        key: string;
        label: string;
    }[];
    rows: Row[];
};
declare const ActivityTable: import("svelte").Component<$$ComponentProps, {}, "">;
type ActivityTable = ReturnType<typeof ActivityTable>;
export default ActivityTable;
