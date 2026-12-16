import type { IconType } from "@tutors/tutors-model-lib";
/** What the card shows of a student's activity. Community's `LoEvent` has this shape; a primitive takes it as a prop and never imports community. */
type StudentActivity = {
    courseTitle: string;
    title: string;
    loRoute: string;
    type: string;
    img?: string;
    icon?: IconType;
    user?: {
        fullName: string;
        avatar: string;
        id: string;
        sentiment: string;
    };
};
type $$ComponentProps = {
    lo: StudentActivity;
    showCourseTitle?: boolean;
};
declare const StudentCard: import("svelte").Component<$$ComponentProps, {}, "">;
type StudentCard = ReturnType<typeof StudentCard>;
export default StudentCard;
