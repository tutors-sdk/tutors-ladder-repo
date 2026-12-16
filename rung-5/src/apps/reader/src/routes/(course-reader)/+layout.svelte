<script lang="ts">
  import CourseShell from "@tutors/ui-navigators/TutorsShell.svelte";
  import type { Snippet } from "svelte";
  import { currentCourse } from "@tutors/runes";
  import { afterNavigate } from "$app/navigation";

  /**
   * Every course page sits in the shell. Lifted from the mono-repo's (course-reader) layout, which
   * also reports learning events, checks enrolment and content locks and highlights search words:
   * those need an account (rung 7) or search (rung 6). What stays is what any reader needs on
   * arrival at a page: the content scrolled into view and keyboard focus moved to it.
   */
  type Props = { children: Snippet };
  let { children }: Props = $props();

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
  });
</script>

<svelte:head>
  <title>{currentCourse?.value?.title}</title>
</svelte:head>

<CourseShell>
  <span id="content-panel"></span>

  {@render children()}
</CourseShell>
