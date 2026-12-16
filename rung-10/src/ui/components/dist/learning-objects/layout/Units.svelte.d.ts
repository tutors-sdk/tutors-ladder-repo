import type { Composite } from "@tutors/tutors-model-lib";
/** Whether this viewer sees anything in the unit: lecturers see every unit, students only what is not hidden or locked. */
export declare function hasVisibleLos(unit: Composite): boolean;
interface Props {
    units: Composite[];
}
declare const Units: import("svelte").Component<Props, {}, "">;
type Units = ReturnType<typeof Units>;
export default Units;
