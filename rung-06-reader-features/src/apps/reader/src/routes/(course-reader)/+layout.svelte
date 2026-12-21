<script lang="ts">
  import CourseShell from "@tutors/ui-navigators/TutorsShell.svelte";
  import type { Snippet } from "svelte";
  import { currentCourse } from "@tutors/runes";
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import { registerCompanionIcons } from "@tutors/themes";
  import { revealMatches } from "@tutors/ui-navigators/search/resource-search";

  /**
   * Every course page sits in the shell. Lifted from the mono-repo's (course-reader) layout, which
   * also reports learning events and checks enrolment and content locks: those need an account
   * (rung 7). What stays is what any reader needs on arrival at a page: the content scrolled into
   * view, keyboard focus moved to it, and the words of a search highlighted.
   */
  type Props = { children: Snippet };
  let { children }: Props = $props();

  // Ladder change: upstream the course service registers a course's own companion icons while it
  // decorates the course, which makes a service import the UI's themes. Here the app does it, as a
  // course becomes current and before the course navigation draws the companions.
  $effect.pre(() => {
    if (currentCourse.value) registerCompanionIcons(currentCourse.value);
  });

  afterNavigate(() => {
    const elemPage = document.querySelector("#content-panel");
    if (elemPage && window.innerWidth >= 600) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      elemPage.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
    // Move keyboard focus to the new page's content, unless the page has already
    // placed it on purpose (an element marked data-autofocus).
    // Pages mount before this runs, so without the check focus is taken straight back.
    const main = document.getElementById("main-content");
    const active = document.activeElement;
    const placedByPage = active instanceof HTMLElement && active.hasAttribute("data-autofocus") && !!main?.contains(active);
    if (!placedByPage) main?.focus({ preventScroll: true });
    // Arriving from a search result (?highlight=words): highlight the words and scroll to the first match once
    // the page has rendered (an empty value clears the last page's highlight). Rule 0028.
    const words = page.url.searchParams.get("highlight") ?? "";
    if (main) {
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      requestAnimationFrame(() => revealMatches(main, words, behavior));
    }
  });
</script>

<svelte:head>
  <title>{currentCourse?.value?.title}</title>
</svelte:head>

<CourseShell>
  <span id="content-panel"></span>

  {@render children()}
</CourseShell>
