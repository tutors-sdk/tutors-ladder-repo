<script lang="ts" module>
  // Not a variable in any file: @tutors/app-config's Vite config writes the version here at build time.
  declare const APP_VERSION: string;
</script>

<script lang="ts">
  import { t } from "@tutors/i18n";

  /**
   * The rung's version, shown once, in the footer.
   *
   * Lifted from the mono-repo's `TutorsVersion.svelte`, less the link to the reader's home site,
   * which needs the site addresses a later rung brings. The version is the one in the
   * rung's root package.json, the one `tutors --version` prints (docs/the-release.md).
   */
  const version = APP_VERSION;
</script>

<!-- data-tutors-build marks the one build-dependent string in the UI so release comparisons can mask it. -->
<p class="footer-version" data-tutors-build="version">{t("footer.version")}{version}</p>
<style>
  .footer-version { font-size: var(--font-caption); color: var(--ui-muted); }
</style>
