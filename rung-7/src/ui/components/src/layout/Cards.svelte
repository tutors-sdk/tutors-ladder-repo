<script lang="ts">
  import { onMount, onDestroy } from "svelte";

  import type { Lo } from "@tutors/model";

  import Card from "./Card.svelte";
  import { currentCourse, isEducator, contentLocks, locksLoaded } from "@tutors/runes";
  import { setShowHide } from "@tutors/model";
  import { rbacService } from "@tutors/rbac";
  import { reportLockChange } from "@tutors/ui-navigators/buttons/lock-change.ts";

  /**
   * A grid of cards. A card is left out if the author hid it; a lecturer's lock greys it out for the
   * lecturer, with an Unlock button, and leaves it out for a student (`@rule-0035`, `@rule-0036`). In a course
   * with locks, a student's grid waits until the locks have loaded, so a locked card never flashes up.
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

{#if los.length > 0 && isLoaded && (isEducator.value || !currentCourse.value?.hasEnrollment || locksLoaded.value)}
  <div class="w-full">
    <div class="ui-grid card-grid">
      {#key refresh}
        {#each los as lo}
          {#if rbacService.isLoCardVisible(lo)}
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
                locked={rbacService.isLoLocked(lo)}
                lecturer={isEducator.value}
                onUnlock={isEducator.value && contentLocks.value.get(lo.route) && !rbacService.isLockPending(lo.route)
                  ? () => reportLockChange(rbacService.toggleContentLock(lo.route, false))
                  : undefined}
              />
            </div>
          {/if}
        {/each}
      {/key}
    </div>
  </div>
{/if}
