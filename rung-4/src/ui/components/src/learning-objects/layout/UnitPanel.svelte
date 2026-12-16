<script lang="ts">
  import type { Lo } from "@tutors/model";
  import { childrenOf } from "@tutors/course";
  import Card from "./Card.svelte";

  /**
   * A unit on the course home page: a heading, its summary, and a panel of its cards.
   *
   * Upstream this is `Units.svelte`/`Panels.svelte` inside the mono-repo's `Composite`
   * page, with side units measured into a side column. Here it is the simple version — a
   * unit is a panel of its visible children — because the side-by-side layout arrives
   * with the lifted `ui-components` on rung 5, and building a measured approximation
   * now would be building the thing rung 5 replaces.
   */
  let { lo }: { lo: Lo } = $props();
  const visible = $derived(childrenOf(lo).filter((child) => !child.hide));
</script>

<section data-testid="unit-panel" class="ui-panel">
  <h2 class="ui-section-title">{lo.title}</h2>
  {#if lo.summary}<p class="ui-muted">{lo.summary}</p>{/if}
  <div class="ui-grid card-grid">
    {#each visible as child (child.id)}
      <Card lo={child} />
    {/each}
  </div>
</section>
