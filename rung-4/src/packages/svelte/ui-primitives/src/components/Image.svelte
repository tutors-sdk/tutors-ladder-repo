<script lang="ts">
  import Icon from "./Icon.svelte";
  import type { Lo } from "@tutors/model";
  let { lo, miniImage = false, class: klass = "" }: { lo: Pick<Lo, "img" | "icon" | "title" | "type">; miniImage?: boolean; class?: string } = $props();
  let failedSource = $state("");
</script>
<span class="lo-artwork {klass}" class:mini={miniImage}>
  {#if lo?.icon}
    <Icon icon={lo.icon.type} color={lo.icon.color} width="100%" height="100%" ariaLabel={lo.title} />
  {:else if lo?.img && failedSource !== lo.img}
    <img src={lo.img} alt={lo.title} onerror={() => failedSource = lo.img ?? ""} />
  {:else}
    <Icon type={lo?.type ?? "course"} height={miniImage ? "40" : "64"} />
  {/if}
</span>
<style>
  .lo-artwork { display: inline-flex; align-items: center; justify-content: center; width: 80px; height: 80px; flex-shrink: 0; }
  .mini { width: 48px; height: 48px; }
  img { width: 100%; height: 100%; object-fit: contain; }
</style>
