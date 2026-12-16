<!-- The stylesheet enters here, once, for every route, and so do the reader's preferences and who is signed in. Nothing about the course is decided in this file. -->
<script lang="ts">
  import "../app.css";
  import { untrack } from "svelte";
  import { tutorsConnectService } from "@tutors/connect";
  import { createIdentityClient } from "@tutors/identity-sveltekit/client";
  import type { LayoutData } from "./$types";
  import { browser } from "$app/env";
  import { themeService } from "@tutors/themes";
  import { locale, SUPPORTED_LOCALES } from "@tutors/i18n";

  /**
   * Lifted from the mono-repo's root layout. The identity client signs in and out through the
   * server's /api/auth; a reader the root load found signed in is reconnected, which switches their
   * course list to the server and refreshes their row (PUT /api/me). The theme, light or dark, card
   * style and reading width come back from localStorage; the language from the cookie the root load
   * read. The page's `lang` follows the language, so a screen reader reads the reader's own words in
   * the right voice.
   */
  interface Props {
    data: LayoutData;
    children: import("svelte").Snippet;
  }
  let { data, children }: Props = $props();

  untrack(() => {
    if (browser) {
      tutorsConnectService.identityClient = createIdentityClient();
      if (data?.user) {
        void tutorsConnectService.reconnect(data.user);
      }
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
