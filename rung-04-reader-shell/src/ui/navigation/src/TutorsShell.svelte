<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Course } from "@tutors/model";
  import MainNavigator from "./MainNavigator.svelte";
  import TutorsVersion from "./footers/TutorsVersion.svelte";

  /**
   * The frame every page sits in: header, scrolling main, footer.
   *
   * A lite version of the mono-repo's `TutorsShell.svelte`, and knowingly throwaway in
   * two respects. Upstream the shell is a CSS grid with a 248px navigation aside — the
   * course tree lives there — and it is styled with `--ui-*` tokens from `@tutors/themes`.
   * Here the aside does not exist yet (the tree is rung 6) and the styling is Tailwind
   * and Skeleton variables only, so nothing in this file survives rung 5's lift of the
   * real shell unchanged. What does survive is the shape: a shell that owns the header
   * and the landmarks, and pages that only fill the main element.
   */
  let { course, children }: { course: Course | null; children: Snippet } = $props();
</script>

<div class="reader-shell">
  <a href="#main-content" class="skip-link">Skip to content</a>
  <header class="shell-header">
    <MainNavigator {course} />
  </header>
  <main id="main-content" tabindex="-1" class="shell-main">
    {@render children()}
  </main>
  <footer class="shell-footer"><TutorsVersion /></footer>
</div>
<style>
  .reader-shell { display: grid; min-height: 100dvh; grid-template-rows: auto 1fr auto; background: var(--ui-canvas); color: var(--ui-ink); }
  .shell-header { z-index: 1; border-bottom: 1px solid var(--ui-border); background: var(--ui-surface); }
  .shell-main { width: 100%; max-width: 1600px; margin-inline: auto; padding: var(--space-8) var(--space-10); outline: none; }
  .shell-footer { border-top: 1px solid var(--ui-border); padding: var(--space-4); color: var(--ui-muted); text-align: center; font-size: var(--font-caption); }
  .skip-link { position: fixed; top: -100px; left: var(--space-4); z-index: 10; padding: var(--space-3); background: var(--ui-brand); color: var(--ui-on-brand); }
  .skip-link:focus { top: var(--space-4); }
  @media (max-width: 1023px) { .shell-main { padding-inline: var(--space-6); } }
  @media (max-width: 767px) { .shell-main { padding: var(--space-5) var(--space-4); } }
</style>
