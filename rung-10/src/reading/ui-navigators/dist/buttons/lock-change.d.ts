import type { LockChangeResult } from "@tutors/rbac";
/**
 * Tell the educator when a lock change from Educator Control or a card's Unlock button was not saved
 * (Rule 0657). The switch is already back on the previous setting, so trying again is the same action.
 */
export declare function reportLockChange(change: Promise<LockChangeResult>): Promise<LockChangeResult>;
