<script lang="ts">
  import { Toast } from "@skeletonlabs/skeleton-svelte";
  import { toaster } from "../utils/toaster";
  import { t } from "@tutors/i18n";

  // The host for the reader's toasts. Lifted from the mono-repo, less the action button a toast can
  // carry there (`meta.actionUrl`): the only toast on this rung, a lock change the server did not
  // save, has nowhere to send the reader, so nothing sets one. Ladder change: the close button is
  // labelled from the catalogue; upstream it says "Close notification" in English only.
</script>

<Toast.Group {toaster}>
  {#snippet children(toast)}
    <Toast
      {toast}
      class="ui-panel shadow-lg"
    >
      <div class="flex items-start gap-3">
        <div class="flex-1">
          <Toast.Title class="text-[length:var(--font-label)] font-semibold">{toast.title}</Toast.Title>
          <Toast.Description class="ui-muted mt-1 text-[length:var(--font-label)]">{toast.description}</Toast.Description>
        </div>
        <div class="flex items-center gap-2">
          <Toast.CloseTrigger aria-label={t("shell.close")} class="ui-muted hover:text-[var(--ui-ink)] text-[length:var(--font-section)] leading-none">
            &times;
          </Toast.CloseTrigger>
        </div>
      </div>
    </Toast>
  {/snippet}
</Toast.Group>
