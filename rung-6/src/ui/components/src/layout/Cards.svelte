<script lang="ts">
  import { onMount, onDestroy } from "svelte";

  import type { Lo } from "@tutors/model";

  import Card from "./Card.svelte";
  import { currentCourse } from "@tutors/runes";
  import { setShowHide } from "@tutors/model";

  /**
   * A grid of cards. Lifted from the mono-repo, less content locks (rung 7): there a card can also
   * be greyed out, or hidden from a student, by a lecturer's lock. Here a card is shown unless the
   * author hid it.
   */
  interface Props {
    los?: Lo[];
  }
  let { los = [] }: Props = $props();

  let pinBuffer = "";
  let ignorePin = "";
  let refresh = $state(true);
  let isLoaded = $state(false);
  let hasKeyListener = false;

  function keypressInput(e: KeyboardEvent) {
    pinBuffer = pinBuffer.concat(e.key);
    if (pinBuffer === ignorePin) {
      los.forEach((lo) => {
        lo.hide = false;
        setShowHide(lo, false);
      });
      refresh = !refresh;
    }
  }

  onMount(async () => {
    // Ladder change: upstream reads properties.ignorepin unguarded, and a course with no
    // properties.yaml has no properties, so the throw left its cards never shown.
    if (currentCourse?.value?.properties?.ignorepin) {
      ignorePin = currentCourse.value.properties.ignorepin.toString();
      window.addEventListener("keydown", keypressInput);
      hasKeyListener = true;
    }
    isLoaded = true;
  });

  onDestroy(() => {
    if (hasKeyListener) {
      window.removeEventListener("keydown", keypressInput);
    }
  });
</script>

{#if los.length > 0 && isLoaded}
  <div class="w-full">
    <div class="ui-grid card-grid">
      {#key refresh}
        {#each los as lo}
          {#if !lo.hide}
            <div class="min-w-0">
              <Card
                cardDetails={{
                  route: lo.route,
                  title: lo.title,
                  type: lo.type,
                  summary: lo.summary,
                  img: lo.img,
                  icon: lo.icon,
                  video: lo.video
                }}
              />
            </div>
          {/if}
        {/each}
      {/key}
    </div>
  </div>
{/if}
