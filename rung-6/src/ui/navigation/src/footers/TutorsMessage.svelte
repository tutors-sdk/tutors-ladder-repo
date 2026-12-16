<script lang="ts">
  import { convertMdToHtml } from "@tutors/model";
  import { sanitizeHtml } from "@tutors/ui-primitives/utils/sanitize";
  import { t } from "@tutors/i18n";

  // The message comes from the locale's catalogue. Upstream rewrites its links to the deployment's own
  // origins (`siteUrls`, from `@tutors/app-config`, rung 10); here they point at the public reader, as the
  // catalogue writes them. Ladder change: upstream converts the message once, on mount, so the footer
  // stays in the language the page opened in; here it follows the language setting.
  const contentHtml = $derived(convertMdToHtml(t("footer.message").replaceAll("](/course/", "](https://tutors.dev/course/")));
</script>

{#if contentHtml}
  <div class="flex w-full items-center justify-center">
    <div class="footer-prose prose dark:prose-invert [&>*]:m-0 min-w-full">
      {@html sanitizeHtml(contentHtml ?? "")}
    </div>
  </div>
{/if}
<style>
  .footer-prose { max-width: none; font-size: var(--font-caption); line-height: var(--leading-ui); color: var(--ui-muted); }
</style>
