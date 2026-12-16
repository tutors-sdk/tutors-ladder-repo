<script lang="ts">
  import { page } from "$app/state";
  import Image from "@tutors/ui-primitives/components/Image.svelte";
  import { currentCourse } from "@tutors/runes";
  import TutorsIcon from "@tutors/ui-primitives/components/TutorsIcon.svelte";

  /**
   * The top bar: the course's picture, title and credits, or the Tutors brand before a course loads.
   *
   * Lifted from the mono-repo's `MainNavigator.svelte`, trimmed of the controls whose rungs have not
   * arrived: the phone menu and contents button (the course tree, rung 6), search and the layout menu
   * (rung 6) and the sign-in profile (rung 7). Labels are plain English until `@tutors/i18n`.
   */
  const isCourseHome = $derived(!!currentCourse.value && page.url.pathname.replace(/\/$/, "") === currentCourse.value.route);
</script>
<nav class="main-navigation" aria-label="Main navigation">
  {#if !currentCourse.value}
    <a data-tour="brand" class="brand" href="/" aria-label="Tutors home"><TutorsIcon widthPlease="38px" /><span>tutors</span></a>
  {/if}
  <div class="course-heading" class:without-course={!currentCourse.value}>
    {#if currentCourse.value}<span class="course-artwork"><Image lo={currentCourse.value} miniImage /></span>{/if}
    <div class="course-title-row">
      <svelte:element this={isCourseHome ? "h1" : "div"} class="course-title" data-testid="title">
        <a data-tour="course-title" title={currentCourse.value?.title} href={currentCourse.value?.route ?? "/"}>{currentCourse.value?.title ?? "My courses"}</a>
      </svelte:element>
      {#if currentCourse.value?.properties?.credits}<span class="course-credits" data-testid="credits" title={currentCourse.value.properties.credits}>{currentCourse.value.properties.credits}</span>{/if}
    </div>
  </div>
</nav>
<style>
  .main-navigation { min-height: 76px; display: flex; align-items: center; gap: var(--space-6); padding: 0 var(--space-6); }
  .brand { display: flex; align-items: center; gap: var(--space-3); width: 200px; flex-shrink: 0; color: var(--ui-ink); font-size: var(--font-brand); font-weight: var(--weight-semibold); text-decoration: none; }
  .course-heading { display: flex; align-items: center; gap: var(--space-2); flex: 1; min-width: 0; }
  .course-title-row { display: flex; flex: 1; min-width: 0; align-items: center; gap: var(--space-2); }
  .course-artwork { display: flex; }
  .course-title { min-width: 0; font-size: var(--font-heading); font-weight: var(--weight-semibold); line-height: var(--leading-heading); color: var(--ui-ink); overflow-wrap: anywhere; }
  /* The course's credits line from properties.yaml: free text of any length, so it gives way to the
     title and is cut off rather than pushing the header's actions off the end. */
  .course-credits { min-width: 0; font-size: var(--font-meta); color: var(--ui-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (max-width: 1023px) {
    .brand { width: auto; }
    .main-navigation { min-height: 64px; gap: var(--space-2); padding-inline: var(--space-4); }
    .course-heading { gap: var(--space-1); }
    .course-title { flex: 1; font-size: var(--font-section); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: normal; }
    .course-artwork, .course-credits, .without-course { display: none; }
    .brand + .course-heading { margin-left: var(--space-2); padding-left: var(--space-3); border-left: 1px solid var(--ui-border); }
  }
  /* A single mobile toolbar; long titles keep their full accessible name and wrap to at most two lines. */
  @media (max-width: 767px) {
    .brand { font-size: var(--font-section); gap: var(--space-2); }
    .main-navigation { min-height: 56px; padding-inline: var(--space-2); gap: var(--space-1); }
    .course-title { font-size: var(--font-body); }
  }
  @media (max-width: 400px) {
    .course-title { font-size: var(--font-label); }
  }
</style>
