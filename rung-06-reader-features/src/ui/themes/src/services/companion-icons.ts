import type { Course } from "@tutors/model";
import { themeService } from "./themes.svelte.ts";

/**
 * Custom companions declared in properties.yaml are rendered by their key
 * (e.g. "piazza"), so that key must exist in the theme icon libraries - exactly
 * like the built-in companions (slack, moodle, ...) which are pre-registered in
 * fluent-icons.ts. Built-in companion keys resolve for free; custom ones do not
 * until we add them here.
 *
 * Ladder change: upstream this function sits in the course service (`lo-tree.ts`) and runs while
 * the course is decorated, which makes a service import the UI's theme package. On the ladder a
 * service never imports UI (dependency-cruiser's `services-import-no-ui`), so the function moves
 * here, beside the icons it registers, and the reader calls it when a course becomes current
 * (`(course-reader)/+layout.svelte`), before the course navigation draws the companions.
 */
export function registerCompanionIcons(course: Course) {
  const companions = course.properties?.companions as unknown as Record<string, { icon?: { type: string; color: string } }> | undefined;
  if (!companions) return;
  for (const [key, companion] of Object.entries(companions)) {
    if (companion?.icon?.type) {
      themeService.addIcon(key, { type: companion.icon.type, color: companion.icon.color });
    }
  }
}
