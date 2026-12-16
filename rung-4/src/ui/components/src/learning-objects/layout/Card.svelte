<script lang="ts">
  import type { Lo } from "@tutors/model";
  import Icon from "@tutors/ui-primitives/components/Icon.svelte";
  import Image from "@tutors/ui-primitives/components/Image.svelte";
  let { lo }: { lo: Lo } = $props();
  const accent: Record<string, string> = {
    course: "#37919b", topic: "#53a878", talk: "#cb9d00", unit: "#cb9d00",
    lab: "#d00034", archive: "#d00034", video: "#ff0032", panelvideo: "#ff0032",
    tutorial: "#008c8f", note: "#53a878", quiz: "#6366f1"
  };
  const resourceAccent = $derived(accent[lo.type] ?? accent.course);
</script>

<article data-testid="card" data-lo-type={lo.type} style:--resource-accent={resourceAccent} class="resource-card">
  <div class="resource-body">
    <div class="resource-heading"><h3>{lo.title}</h3><span class="resource-type" title={lo.type}><Icon type={lo.type} height="30" /><span class="visually-hidden">{lo.type}</span></span></div>
    <Image lo={lo} />
    {#if lo.summary}<p class="resource-summary">{lo.summary}</p>{/if}
  </div>
</article>
<style>
  .resource-card { display: flex; height: var(--card-height); min-width: 0; flex-direction: column; overflow: hidden; padding: var(--space-5); border: 1px solid var(--resource-accent); border-block-width: 8px; border-radius: var(--radius-panel); background: color-mix(in srgb, var(--resource-accent) 10%, var(--ui-surface)); color: var(--ui-ink); }
  .resource-body { display: flex; min-height: 0; flex: 1; flex-direction: column; }
  .resource-heading { display: flex; justify-content: space-between; gap: var(--space-3); }
  h3 { font-size: var(--font-size-19); font-weight: var(--weight-semibold); }
  .resource-type { display: inline-flex; flex-shrink: 0; align-items: center; color: var(--resource-accent); }
  .visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
  :global(.lo-artwork) { display: flex; width: min(var(--card-artwork), 100%); height: var(--card-artwork); min-height: 64px; align-self: center; justify-content: center; margin-block: auto; }
  :global(.lo-artwork img) { width: 100%; height: 100%; object-fit: contain; }
  .resource-summary { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; line-clamp: 3; -webkit-line-clamp: 3; color: var(--ui-muted); text-align: center; font-size: var(--font-label); }
  @media (max-width: 767px) { .resource-card { padding: var(--space-3); border-block-width: 6px; } }
</style>
