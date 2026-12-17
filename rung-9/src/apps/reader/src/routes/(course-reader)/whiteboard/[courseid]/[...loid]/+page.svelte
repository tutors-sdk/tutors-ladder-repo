<script lang="ts">
  import type { PageData } from "./$types.js";
  import Context from "@tutors/ui-components/structure/Context.svelte";
  import WhiteboardViewer from "@tutors/ui-components/content/whiteboard/WhiteboardViewer.svelte";

  interface Props {
    data: PageData;
  }
  let { data }: Props = $props();
</script>

<Context lo={data.lo}>
  <!-- Ladder change: the page's heading. Upstream's whiteboard page has none, so it is the only page of
       the reader without a level-1 heading, which a screen reader's user navigates by. -->
  <h1 class="ui-title whiteboard-title">{data.lo.title}</h1>
  <WhiteboardViewer lo={data.lo} />
</Context>

<style>
  .whiteboard-title { margin-bottom: var(--space-4); }
</style>
