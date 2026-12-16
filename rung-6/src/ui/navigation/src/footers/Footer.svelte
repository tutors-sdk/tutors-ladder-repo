<script lang="ts">
  import { currentCourse } from "@tutors/runes";
  import TutorsIcon from "@tutors/ui-primitives/components/TutorsIcon.svelte";
  import TutorsMessage from "./TutorsMessage.svelte";
  import { t } from "@tutors/i18n";

  // Lifted from the mono-repo, less the build's version number (it comes from the shared Vite
  // configuration, `@tutors/app-config`) and the sponsor's logo, which is fetched from its own site.
</script>

{#if currentCourse?.value?.footer}
  <div class="w-full">
    <img src="https://{currentCourse?.value?.courseUrl}/{currentCourse?.value?.footer}" alt={t("footer.sponsorsAlt")} class="w-full" />
  </div>
{:else}
  <div class="footer-content">
    <TutorsIcon widthPlease="28px" />
    <div class="footer-message"><TutorsMessage /></div>
  </div>
{/if}
<style>
  .footer-content { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-4); padding: var(--space-5) var(--space-6); color: var(--ui-muted); background: var(--ui-surface); }
  .footer-message { flex: 1; min-width: min(100%, 260px); }
</style>
