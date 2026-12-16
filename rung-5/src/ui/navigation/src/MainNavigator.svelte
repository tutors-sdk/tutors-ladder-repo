<script lang="ts">
  import type { Course } from "@tutors/model";
  import { assetUrl } from "@tutors/course";

  /**
   * The essential top bar: brand, course artwork, course title, credits.
   *
   * This is the stripped core of the mono-repo's `MainNavigator.svelte`. Everything else
   * in that file needs a rung this one does not have: search and the layout menu need
   * their packages (rung 5's components, rung 6's settings), the connect profile needs an
   * account (rung 7), the mobile sidebar and toc button need the course tree (rung 6),
   * and every label in it goes through `t()` from `@tutors/i18n` (rung 7) — so the few
   * strings here are plain English, honestly hardcoded.
   *
   * The course title is the page's `<h1>`: this app has one page, and the home page is
   * it. (Upstream the same trick is conditional — the title is an `<h1>` only when the
   * reader is already on the course home page.)
   */
  let { course }: { course: Course | null } = $props();
  const credits = $derived.by(() => {
    const value: unknown = course?.properties?.credits;
    return typeof value === "string" && value !== "" ? value : undefined;
  });
</script>

<nav data-testid="main-navigator" aria-label="Main navigation" class="flex min-h-16 items-center gap-4 px-4 md:px-6">
  {#if course}
    {#if assetUrl(course.img)}
      <img src={assetUrl(course.img)} alt="" class="h-10 w-10 shrink-0 rounded object-cover" />
    {/if}
    <div class="flex min-w-0 flex-wrap items-baseline gap-x-3">
      <h1 data-testid="title" class="truncate text-lg font-semibold">
        <a href={course.route || "/"} class="hover:underline">{course.title}</a>
      </h1>
      {#if credits}<span data-testid="credits" class="truncate text-sm opacity-70" title={credits}>{credits}</span>{/if}
    </div>
  {:else}
    <a href="/" class="text-lg font-semibold tracking-tight">tutors</a>
  {/if}
</nav>
