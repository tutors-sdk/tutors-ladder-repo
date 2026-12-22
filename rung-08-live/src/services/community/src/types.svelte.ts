/**
 * Presence's and Tutors Live's types: one student's latest learning object (LoRecord), the row it is
 * stored in, and the two services. Lifted from the mono-repo, less the analytics and catalogue
 * services' types (rung 10).
 */
import type { Course, IconType, Lo, TutorsId } from "@tutors/model";
import type { Subscription } from "@tutors/realtime";
/**
 * Minimal user information for learning object interactions
 */
export interface LoUser {
  fullName: string;
  avatar: string;
  id: string;
  sentiment: string;
}

/**
 * Record of user interaction with a learning object
 * Uses Svelte's state management for reactivity
 */
export class LoRecord {
  courseId: string = $state("");
  courseUrl: string = $state("");
  courseTitle: string = $state("");
  loRoute: string = $state("");
  title: string = $state("");
  img?: string = $state("");
  icon?: IconType = $state();
  isPrivate: boolean = $state(false);
  user?: LoUser = $state<LoUser | undefined>();
  type: string = $state("");

  constructor(data: any) {
    Object.assign(this, data);
  }
}

/** Row from tutors-connect-latest (one latest snapshot per student per course). */
export type TutorsConnectLatestRow = {
  course_id: string;
  student_id: string;
  payload: Record<string, unknown>;
  received_at: string;
};

/** Learning-object presence / activity record (live, time, Realtime broadcast payloads). */
export type LoEvent = LoRecord;

/**
 * Every Realtime broadcast Tutors sends, by event name, with what it carries. A Tutors Live tab of the
 * last release may still be listening, so the release contract reads this interface
 * (tools/release/realtime.ts): an event or a field removed or retyped needs a major release, one added
 * a minor.
 */
export interface RealtimeMessages {
  "lo-event": LoEvent;
}

/**
 * Service for managing real-time user presence and interactions
 * Tracks student activity and broadcasts learning object interactions
 */
export interface PresenceService {
  /** Currently online students in the active course */
  studentsOnline: { value: LoRecord[] };
  /** Tutors Live's subscription to the monitored course's activity */
  courseSubscription: Subscription | null;
  /** Lookup table for quick access to student events */
  studentEventMap: Map<string, LoRecord>;
  /** ID of the course currently being monitored */
  listeningTo: string;

  /**
   * Process incoming student activity messages
   * @param payload - Supabase broadcast payload with student activity data
   */
  studentListener(payload: { type: string; event: string; [key: string]: any }): void;

  /**
   * Notify other users about learning object interaction
   * @param course - Course being accessed
   * @param lo - Learning object being viewed
   * @param student - Student viewing the content
   */
  sendLoEvent(course: Course, lo: Lo, student: TutorsId): void;

  /**
   * Begin monitoring activity in a specific course over Realtime (Tutors Live's course page)
   * @param courseId - Identifier of course to monitor
   */
  startPresenceListener(courseId: string): Promise<void>;

  /**
   * Show a course's online list from stored activity, refreshed every 60 seconds while the tab is visible.
   * The reader uses this instead of a Realtime subscription.
   * @param courseId - Identifier of course to list
   */
  startCourseRoster(courseId: string): Promise<void>;

  /** Reload the online list of the course being listed. */
  refreshCourseRoster(): Promise<void>;

  /** Stop monitoring or listing the current course and clear its activity. */
  stopPresenceListener(): void;
}

/**
 * Service for managing real-time course interactions and student presence
 * Provides course-wide and platform-wide activity monitoring
 */
export interface LiveService {
  /** Currently monitored course identifier */
  listeningForCourse: { value: string };
  /** List of courses with active users */
  coursesOnline: { value: LoRecord[] };
  /** List of all active students in current course */
  studentsOnline: { value: LoRecord[] };
  /** Quick lookup for student activity by ID */
  studentEventMap: Map<string, LoRecord>;
  /** Quick lookup for course activity by ID */
  courseEventMap: Map<string, LoRecord>;
  /** Subscription to the monitored course's activity */
  courseSubscription: Subscription | null;
  /** Flag indicating if global monitoring is active */
  listeningAll: boolean;

  /**
   * Process individual student activity
   * @param payload - Supabase broadcast payload containing student update
   */
  studentListener(payload: { type: string; event: string; [key: string]: any }): void;

  /**
   * Process course-level activity
   * @param payload - Supabase broadcast payload containing course update
   */
  courseListener(payload: { type: string; event: string; [key: string]: any }): void;

  /**
   * Handle incoming broadcast messages for both course and student events
   * @param payload - Supabase broadcast payload to process
   */
  broadcastListener(payload: { type: string; event: string; [key: string]: any }): void;

  /**
   * Begin monitoring platform-wide activity
   */
  startGlobalPresenceService(): Promise<void>;

  /** Stop monitoring platform-wide activity and clear its records. */
  stopGlobalPresenceService(): void;

  /**
   * Begin monitoring activity in a specific course
   * @param courseId - Course to monitor
   */
  startCoursePresenceListener(courseId: string): void;
}
