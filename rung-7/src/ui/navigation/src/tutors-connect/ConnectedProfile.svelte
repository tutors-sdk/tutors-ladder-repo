<script lang="ts">
  /**
   * Identity only: who I am, and what is true of me on every course. Anything keyed by a courseId is
   * a course tool and lives in CourseNavigation.
   *
   * Lifted from the mono-repo, less presence: the chip on the avatar saying whether I share it, the
   * switch that turns it on and off, and the sentiment it shows of me all arrive at rung 8.
   */
  import { tutorsConnectService } from "@tutors/connect";
  import MenuItem from "@tutors/ui-primitives/components/MenuItem.svelte";
  import Menu from "@tutors/ui-primitives/components/Menu.svelte";
  import { tutorsId } from "@tutors/runes";
  import { t } from "@tutors/i18n";

  function logout() {
    tutorsConnectService.disconnect("/");
  }

  // Ladder change: upstream shows the browser's broken-image box, with a clipped alt text, when the
  // avatar cannot be loaded (offline, or the stand-in GitHub's made-up address). The initial stands in.
  let avatarFailed = $state(false);
  const name = $derived(tutorsId.value?.name || tutorsId.value?.login || "");
</script>

{#snippet menuSelector()}
  <div class="flex h-11 w-11 items-center">
    {#if tutorsId.value?.image && !avatarFailed}
      <img class="h-11 w-11 rounded-full border border-[var(--ui-border)]" src={tutorsId.value.image} alt={name} onerror={() => (avatarFailed = true)} />
    {:else}
      <span role="img" aria-label={name} class="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] font-semibold">{name.slice(0, 1).toUpperCase()}</span>
    {/if}
  </div>
{/snippet}

{#snippet menuContent()}
  <p class="menu-name">{tutorsId.value?.name || tutorsId.value?.login}</p>
  <ul class="space-y-1">
    <MenuItem link="https://github.com/{tutorsId.value?.login}" text={t("menu.githubProfile")} type="github" targetStr="_blank" />
    <MenuItem text={t("menu.disconnect")} type="logout" onClick={logout} />
  </ul>
{/snippet}

<div data-tour="profile">
  <Menu {menuSelector} {menuContent} ariaLabel={t("menu.profile")} />
</div>
