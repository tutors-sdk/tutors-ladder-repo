<script lang="ts">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { afterNavigate } from "$app/navigation";
  import Footer from "./footers/Footer.svelte";
  import MainNavigator from "./MainNavigator.svelte";

  /**
   * The frame every course page sits in: header, a scrolling main, footer.
   *
   * Lifted from the mono-repo's `TutorsShell.svelte`. Upstream the grid has a second column, a
   * 248px aside holding the course navigation (the open resource's card, a lab's steps, the course
   * tree): that is the whole-course view, and it arrives with rung 6. So does the guided tour, and
   * the toast host waits for something to announce. Labels are plain English until `@tutors/i18n`.
   */
  let { children }: { children: Snippet } = $props();

  // Phones tuck the header away while the reader scrolls down and bring it back on any scroll up, so the
  // page gets the whole screen (CSS below; only phones move it). Near the top, or when focus moves into
  // the header, it stays in view.
  let headerHeight = $state(0);
  let tucked = $state(false);
  let lastTop = 0;
  function onScroll(event: Event) {
    const top = (event.currentTarget as HTMLElement).scrollTop;
    const delta = top - lastTop;
    lastTop = top;
    if (top <= headerHeight) tucked = false;
    else if (delta > 4) tucked = true;
    else if (delta < -4) tucked = false;
  }

  afterNavigate(({ to }) => {
    if (to?.url.hash) return;
    document.querySelector<HTMLElement>(".shell-main")?.scrollTo({ top: 0, left: 0, behavior: "auto" });
  });
</script>

<div class="tutors-shell" style:--header-height={`${headerHeight}px`}>
  <a href="#main-content" class="skip-link">Skip to content</a>
  <header class="shell-header" class:tucked bind:offsetHeight={headerHeight} onfocusin={() => (tucked = false)}><MainNavigator /></header>
  <!-- The page and the site footer scroll together, but the footer sits outside main so it is the contentinfo landmark. Rule 0171. -->
  <div class="shell-main" onscroll={onScroll}>
    <main id="main-content" tabindex="-1" data-route={page.url.pathname}>{@render children()}</main>
    <footer aria-label="Site footer"><Footer /></footer>
  </div>
</div>

<style>
  .tutors-shell { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); height: 100dvh; background: var(--ui-canvas); }
  .shell-header { grid-column: 1 / -1; z-index: 30; background: var(--ui-surface); border-bottom: 1px solid var(--ui-border); }
  .shell-main { display: grid; grid-template-rows: 1fr auto; min-width: 0; overflow-y: auto; scroll-padding-block: var(--space-6); }
  main { min-width: 0; outline: none; }
  footer { margin-top: var(--space-12); border-top: 1px solid var(--ui-border); }
  .skip-link { position: fixed; left: var(--space-4); top: -100px; z-index: 10000; padding: var(--space-3); background: var(--ui-brand); color: var(--ui-on-brand); }
  .skip-link:focus { top: var(--space-4); }
  /* Phones: the header floats over the top of the page (which starts below it) so it can slide away without
     the page jumping. Rule 0062. */
  @media (max-width: 767px) {
    .tutors-shell { position: relative; grid-template-rows: minmax(0, 1fr); }
    .shell-header { position: absolute; inset: 0 0 auto; transition: transform 200ms ease-out; }
    .shell-header.tucked { transform: translateY(-100%); }
    .shell-main { padding-top: var(--header-height); scroll-padding-top: calc(var(--header-height) + var(--space-6)); }
  }
  @media (max-width: 767px) and (prefers-reduced-motion: reduce) { .shell-header { transition: none; } }
</style>
