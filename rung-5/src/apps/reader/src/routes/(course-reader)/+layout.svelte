<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Course } from "@tutors/model";
  import { page } from "$app/state";
  import TutorsShell from "@tutors/ui-navigators/TutorsShell.svelte";

  let { children }: { children: Snippet } = $props();

  // A layout's own `data` holds only what a layout loads, and the course is loaded by the
  // page below it. `page.data` is every load's data merged, so the shell reads it there.
  // Rung 5 replaces this with the `currentCourse` rune from `@tutors/runes`, as upstream.
  const course = $derived((page.data.course as Course | undefined) ?? null);
</script>

<TutorsShell {course}>
  {@render children()}
</TutorsShell>
