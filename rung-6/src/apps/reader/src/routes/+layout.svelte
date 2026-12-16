<!-- The stylesheet enters here, once, for every route, and so do the reader's preferences. Nothing about the course is decided in this file. -->
<script lang="ts">
  import "../app.css";
  import { untrack } from "svelte";
  import type { LayoutData } from "./$types";
  import { browser } from "$app/env";
  import { themeService } from "@tutors/themes";
  import { locale, SUPPORTED_LOCALES } from "@tutors/i18n";

  /**
   * Lifted from the mono-repo's root layout, less signing in again on arrival (rung 7). The theme,
   * light or dark, card style and reading width come back from localStorage; the language from the
   * cookie the root load read. The page's `lang` follows the language, so a screen reader reads
   * the reader's own words in the right voice.
   */
  interface Props {
    data: LayoutData;
    children: import("svelte").Snippet;
  }
  let { data, children }: Props = $props();

  untrack(() => {
    if (browser) {
      themeService.initDisplay();
      if (data?.locale && SUPPORTED_LOCALES.includes(data.locale as typeof SUPPORTED_LOCALES[number])) {
        locale.value = data.locale as typeof locale.value;
      }
    }
  });

  $effect(() => {
    if (browser) {
      document.documentElement.lang = locale.value;
    }
  });
</script>

{@render children()}
