/**
 * Public entry point of @tutors/rbac: roles and permissions, and the reader's rbacService, which decides
 * educator status and which learning objects are locked. The lock store is the reader's to supply
 * (`setLockStore`); upstream this package holds it.
 */
export type { Role, Permission, ContentLock, LockStore, LockWriteResult } from "./types.ts";
export { roleHasPermission, getPermissionsForRole } from "./permissions.ts";
export { rbacService, isLoRouteLocked, setLockStore, type LockChangeResult } from "./rbac-service.svelte.ts";
