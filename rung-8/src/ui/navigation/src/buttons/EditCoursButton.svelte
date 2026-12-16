<script lang="ts">
  import { page } from "$app/state";
  import { currentCourse, currentLabStepIndex, currentLo } from "@tutors/runes";
  import Icon from "@tutors/ui-primitives/components/Icon.svelte";
  import { t } from "@tutors/i18n";

  let { labelled = false } = $props();
  let editRoute = $state(currentCourse?.value?.properties.github);

  let currentLabStep = "";

  $effect(() => {
    currentLabStep = String(currentLabStepIndex.value).padStart(2, "0") + ".";
  });

  function insertSubstringAfterLastSlash(originalString: string, substringToInsert: string) {
    const lastSlashIndex = originalString.lastIndexOf("/");
    if (lastSlashIndex !== -1) {
      return originalString.slice(0, lastSlashIndex + 1) + substringToInsert + originalString.slice(lastSlashIndex + 1);
    }
    return originalString + substringToInsert;
  }

  $effect(() => {
    // Ladder change: read through a plain record. SvelteKit types `page.params` from the routes of the app
    // that builds this component, and Tutors Live, the second app from rung 8, has no `loid` route.
    const params = page.params as Record<string, string | undefined>;
    let loRoute = "";
    if (params.loid) {
      loRoute = params.loid;
      if (currentLo?.value?.type == "lab") {
        const lastSegment = params.loid.substring(params.loid.lastIndexOf("/") + 1);
        if (!lastSegment.startsWith("book")) {
          loRoute = insertSubstringAfterLastSlash(params.loid, currentLabStep);
          loRoute = loRoute + ".md?plain=1";
        }
      } else if (currentLo?.value?.type == "note") {
        loRoute = loRoute + "/note.md?plain=1";
      }
    }
    editRoute = `${currentCourse?.value?.properties.github}/${loRoute}`;
  });
</script>

<a data-tour="edit-course" href={editRoute} target="_blank" rel="noopener noreferrer" class="nav-row" aria-label={t("nav.edit.tip")}>
  <Icon type="edit" />{#if labelled}<span>{t("nav.edit.tip")}</span>{/if}<span aria-hidden="true">↗</span>
</a>
