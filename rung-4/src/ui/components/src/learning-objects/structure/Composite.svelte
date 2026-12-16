<script lang="ts">
  import type { Course, Lo } from "@tutors/model";
  import { childrenOf } from "@tutors/course";
  import UnitPanel from "../layout/UnitPanel.svelte";
  import Card from "../layout/Card.svelte";
  import Image from "@tutors/ui-primitives/components/Image.svelte";

  /**
   * Renders the course home page from the already-loaded, decorated course.
   * Fetching belongs to CourseService and the route loader, as in the mono repo.
   * The deck groups consecutive non-unit learning objects into a card grid and gives
   * each unit its own panel; deeper navigators arrive on later rungs.
   */
  let { composite: course }: { composite: Course } = $props();

  type Group = { kind: "unit"; lo: Lo } | { kind: "cards"; los: Lo[] };
  const groups = $derived.by<Group[]>(() => {
    const grouped: Group[] = [];
    for (const lo of course ? childrenOf(course).filter((child) => !child.hide) : []) {
      if (lo.type === "unit") {
        grouped.push({ kind: "unit", lo });
      } else {
        const last = grouped[grouped.length - 1];
        if (last?.kind === "cards") last.los.push(lo);
        else grouped.push({ kind: "cards", los: [lo] });
      }
    }
    return grouped;
  });
</script>

<section class="ui-page composite-page">
  <section class="course-intro">
      <Image lo={course} class="course-artwork" />
      <div><p class="ui-eyebrow">Course</p><h2 class="ui-title">{course.title}</h2>
        {#if course.summary}<p data-testid="course-summary" class="ui-muted">{course.summary}</p>{/if}
      </div>
    </section>

    <div data-testid="deck" class="mt-8 flex flex-col gap-8">
      {#each groups as group, index (index)}
        {#if group.kind === "unit"}
          <UnitPanel lo={group.lo} />
        {:else}
          <div class="ui-grid card-grid">
            {#each group.los as lo (lo.id)}
              <Card {lo} />
            {/each}
          </div>
        {/if}
      {/each}
    </div>
</section>
<style>
  .course-intro { display: flex; align-items: center; gap: var(--space-6); margin-bottom: var(--space-8); padding: var(--space-6); border: 1px solid var(--ui-border); border-radius: var(--radius-panel); background: var(--ui-surface); }
  .course-intro > div { display: grid; gap: var(--space-2); }
  :global(.course-artwork) { width: 120px; height: 96px; flex: none; border-radius: var(--radius-card); }
  :global(.course-artwork img) { width: 100%; height: 100%; object-fit: cover; }
  .course-intro h2 { overflow-wrap: anywhere; }
  .course-intro p { margin: 0; }
  [data-testid="deck"] { display: grid; gap: var(--space-6); }
  @media (max-width: 560px) { .course-intro { align-items: flex-start; flex-direction: column; } }
</style>
