<script lang="ts">
  import { rbacService } from "@tutors/rbac";
  import type { Lo, Panels } from "@tutors/model";
  import Note from "../content/Note.svelte";
  import TalkClient from "../content/talk/TalkClient.svelte";
  import Video from "../content/Video.svelte";
  import Podcast from "../content/Podcast.svelte";

  // Panels are learning objects drawn in place on their topic rather than as cards. What the author
  // hid, and what a lecturer locked, is withheld from a student; a lecturer sees every panel not hidden.
  interface Props {
    panels: Panels;
  }
  let { panels }: Props = $props();
  const visible = (lo: Lo) => rbacService.isLoVisibleToStudent(lo);
</script>

<div class="panel-stack">
{#each (panels?.panelPodcasts ?? []).filter(visible) as lo}
  <Podcast {lo} />
{/each}

{#each (panels?.panelVideos ?? []).filter(visible) as lo}
  <Video {lo} />
{/each}
{#each (panels?.panelTalks ?? []).filter(visible) as lo}
  <TalkClient {lo} />
{/each}
{#each (panels?.panelNotes ?? []).filter(visible) as lo}
  <Note {lo} />
{/each}

</div>
<style>
  .panel-stack { display: grid; gap: var(--space-4); min-width: 0; }
  /* :empty never matches (template whitespace), so key the spacing on actual panels. */
  .panel-stack:has(> :global(*)) { margin-bottom: var(--space-4); }
</style>
