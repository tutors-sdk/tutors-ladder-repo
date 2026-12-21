<script lang="ts">
  import type { Lo } from "@tutors/model";
  import LoContextTreeView from "@tutors/ui-primitives/components/LoContextTreeView.svelte";

  let { lo, expandAll = false }: { lo: Lo; expandAll?: boolean } = $props();

  // The tree view is a primitive, so it is told which learning objects to show rather than asking rbac itself.
  // Lifted from the mono-repo, less content locks (rung 7): there a student also loses what a lecturer
  // locked, and the tree waits for the course's locks to load. Here only the author's `hide` removes one.
  function isVisible(child: Lo): boolean {
    return !child.hide;
  }
</script>

{#if lo}
  <LoContextTreeView {lo} {expandAll} {isVisible} />
{/if}
