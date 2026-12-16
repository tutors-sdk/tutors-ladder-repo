export type Role = "student" | "educator";

export type Permission =
  | "broadcast"
  | "quiz:manage"
  | "analytics:view"
  | "content:lock";

export interface ContentLock {
  id?: string;
  course_id: string;
  lo_route: string;
  locked: boolean;
  locked_by: string;
  locked_at?: string;
}

/**
 * What happened to a lock change: saved by the server, refused by it, sent to a server with no lock database
 * to save it in, or not answered because the server could not be reached.
 */
export type LockWriteResult = "saved" | "refused" | "unavailable" | "unreachable";

/**
 * Where a course's locks are read and written. Ladder change: upstream this is the module
 * `lock-store.ts` in this package; here it is an interface the reader fills (see rbac-service.svelte.ts).
 */
export interface LockStore {
  getLocksForCourse(courseId: string): Promise<ContentLock[]>;
  upsertLock(courseId: string, loRoute: string, locked: boolean): Promise<LockWriteResult>;
}
