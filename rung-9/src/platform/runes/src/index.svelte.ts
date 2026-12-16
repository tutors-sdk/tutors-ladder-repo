/**
 * The state every page of the reader shares, lifted from the mono-repo's `@tutors/runes`.
 *
 * A route loads a course and a learning object; the shell, the breadcrumbs and the lab pager
 * want to know which. Passing them down as props would thread one value through every layer
 * between the route and the navigator, so they live here, as Svelte 5 runes that any component
 * can read and a load function can set.
 *
 * Rung 7 adds the signed-in reader, the educator flag and the content locks; rung 8 the notebook cell
 * on screen. Upstream also holds the Adobe viewer's readiness (never, on this ladder: the viewer is not
 * lifted) and an animation delay nobody reads yet.
 */
import type { Course, Lo, TutorsId } from "@tutors/model";

export const rune = <T>(initialValue: T) => {
  let _rune = $state(initialValue);
  return {
    get value() {
      return _rune;
    },
    set value(v: T) {
      _rune = v;
    }
  };
};

// Lazy initialization to avoid SSR issues
let _currentLabStepIndex: ReturnType<typeof rune<number>> | null = null;
let _currentLo: ReturnType<typeof rune<Lo | null>> | null = null;
let _currentCourse: ReturnType<typeof rune<Course | null>> | null = null;
let _courseProtocol: ReturnType<typeof rune<string>> | null = null;
let _currentNotebookCellIndex: ReturnType<typeof rune<number>> | null = null;
export const currentLabStepIndex = {
  get value() { return (_currentLabStepIndex ??= rune(0)).value; },
  set value(v) { (_currentLabStepIndex ??= rune(0)).value = v; }
};

export const currentLo = {
  get value() { return (_currentLo ??= rune<Lo | null>(null)).value; },
  set value(v) { (_currentLo ??= rune<Lo | null>(null)).value = v; }
};

export const currentCourse = {
  get value() { return (_currentCourse ??= rune<Course | null>(null)).value; },
  set value(v) { (_currentCourse ??= rune<Course | null>(null)).value = v; }
};

// Initialize before conditional rendering so the profile subscribes to sign-in changes.
export const tutorsId = rune<TutorsId | null>(null);

export const courseProtocol = {
  get value() { return (_courseProtocol ??= rune("https://")).value; },
  set value(v) { (_courseProtocol ??= rune("https://")).value = v; }
};

// Access checks may first read these inside a derived expression. Create their
// state here so that expression subscribes to subsequent permission updates.
export const isEducator = rune(false);
export const contentLocks = rune<Map<string, boolean>>(new Map());
export const locksLoaded = rune(false);

// The cell of the notebook on screen. A lab's step comes from the route, but a notebook is one page, so
// the page publishes it here for the course navigation to mark. It is not a lab step: EditCoursButton
// builds a source path from currentLabStepIndex, and a notebook is a single file.
export const currentNotebookCellIndex = {
  get value() { return (_currentNotebookCellIndex ??= rune(0)).value; },
  set value(v) { (_currentNotebookCellIndex ??= rune(0)).value = v; }
};
