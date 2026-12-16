<script lang="ts">
  import { convertMdToHtml } from "@tutors/model";
  import { onMount } from "svelte";
  import { sanitizeHtml } from "@tutors/ui-primitives/utils/sanitize";
  let contentHtml = $state("");

  // The message is the English one from the mono-repo's locale file, and its links point at the
  // public reader: per-deployment origins come from `@tutors/app-config` on a later rung.
  onMount(async () => {
    contentHtml = convertMdToHtml("An [Open Learning Web Toolkit](https://tutors.dev/course/tutors-reference-manual): Explore [What's New in Tutors](https://tutors.dev/note/tutors-reference-manual/side/note-whats-new)");
  });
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
