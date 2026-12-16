<script lang="ts">
  import type { Lo, Podcast as PodcastLo } from "@tutors/model";
  import Cards from "../layout/Cards.svelte";
  import Video from "../content/Video.svelte";
  import { currentCourse, isEducator, locksLoaded } from "@tutors/runes";
  import { rbacService } from "@tutors/rbac";
  import SecondaryNavigator from "@tutors/ui-navigators/SecondaryNavigator.svelte";
  import Podcast from "../content/Podcast.svelte";
  import { t } from "@tutors/i18n";

  // Every learning object of one type in the course. Lifted from the mono-repo: in a course with locks,
  // a student waits for them before videos and podcasts are shown, so a locked one never flashes up.
  interface Props {
    los: Lo[];
    type: string;
  }
  let { los, type }: Props = $props();

  let visibleLos = $derived(
    los.filter((lo) => rbacService.isLoVisibleToStudent(lo)),
  );
  let panelVideos = $derived(visibleLos.filter((lo) => lo.type === "panelvideo"));
  let talkVideos = $derived(visibleLos.filter((lo) => lo.type !== "panelvideo"));
  let locksReady = $derived(
    isEducator.value || !currentCourse.value?.hasEnrollment || locksLoaded.value,
  );
</script>

<SecondaryNavigator lo={currentCourse.value} parentCourse={currentCourse.value?.properties?.parent} />
<div class="ui-page">
  <p class="ui-eyebrow">{t("shell.resources")}</p>
  <h1 class="ui-title wall-title capitalize">{type}</h1>
  <!-- Ladder change: each card's title is a level-3 heading, as it is under a unit's level-2 title, so a wall
       needs a level 2 between them for the headings to go down one at a time (axe's heading-order). -->
  <h2 class="sr-only">{t("shell.resources")}</h2>
  {#key los}
    {#if type !== "video" && type !== "podcast"}
      <Cards {los} />
    {:else if locksReady}
      {#if type === "podcast"}
        <div class="ui-grid">
          {#each visibleLos as lo}<Podcast lo={lo as PodcastLo} hideSummary={true} />{/each}
        </div>
      {:else}
        <div class="flex flex-wrap justify-center">
          {#each panelVideos as lo}
            <div class="flex justify-center">
              <Video {lo} />
            </div>
          {/each}
        </div>
        <div class="flex flex-wrap justify-center">
          {#each talkVideos as lo}
            <div class="flex justify-center">
              <Video {lo} />
            </div>
          {/each}
        </div>
      {/if}
    {/if}
  {/key}
</div>
<style>
  .wall-title { margin-block: var(--space-2) var(--space-6); }
</style>
