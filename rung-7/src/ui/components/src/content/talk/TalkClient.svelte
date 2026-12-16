<script lang="ts">
  import { browser } from "$app/env";
  import type { Talk } from "@tutors/model";
  import { isMarpContent } from "@tutors/course/markdown";

  /**
   * A talk: Marp slides drawn from the markdown, or a PDF in the browser's own reader (pdf.js).
   *
   * Lifted from the mono-repo, which offers a second PDF reader, Adobe's embedded viewer, and
   * makes it the default. That viewer needs a client id and Adobe's script from Adobe's site, so
   * the ladder leaves it out and the browser reader is the only one. The picker between the two
   * goes with it; "Open original" stays.
   */
  interface Props {
    lo: Talk;
    orientation?: "landscape" | "portrait";
  }
  let { lo }: Props = $props();

  const isMarp = $derived(isMarpContent(lo));
</script>

{#if !isMarp}
  <div class="ui-actions mb-4">
    <a class="ui-button ml-auto" href={lo.pdf} target="_blank" rel="noopener noreferrer">Open original ↗</a>
  </div>
{/if}
{#if isMarp && browser}
  {#await import("./TalkMarp.svelte")}
    <div class="flex min-h-64 items-center justify-center">
      <p role="status" class="ui-muted">Loading presentation…</p>
    </div>
  {:then { default: TalkMarp }}
    <TalkMarp {lo} />
  {/await}
{:else if browser}
  {#await import("./TalkMozilla.svelte")}
    <div class="flex min-h-64 items-center justify-center">
      <p role="status" class="ui-muted">Loading presentation…</p>
    </div>
  {:then { default: TalkMozilla }}
    <TalkMozilla {lo} />
  {/await}
{:else}
  <div class="flex min-h-64 items-center justify-center">
    <p role="status" class="ui-muted">Loading presentation…</p>
  </div>
{/if}
