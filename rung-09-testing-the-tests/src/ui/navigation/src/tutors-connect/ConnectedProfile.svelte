<script lang="ts">
  /**
   * Identity only: who I am, and what is true of me on every course. Anything keyed by a courseId -
   * live now, who is online - is a course tool and lives in CourseNavigation, so each of those has one
   * home, one name and one visibility rule.
   *
   * Lifted from the mono-repo, with presence: the chip on the avatar saying whether I share it, the
   * switch that turns it on and off, and the sentiment it shows of me.
   */
  import { tutorsConnectService } from "@tutors/connect";
  import MenuItem from "@tutors/ui-primitives/components/MenuItem.svelte";
  import Menu from "@tutors/ui-primitives/components/Menu.svelte";
  import { tutorsId } from "@tutors/runes";
  import { t } from "@tutors/i18n";
  import Icon from "@tutors/ui-primitives/components/Icon.svelte";
  import CourseSentimentButton from "../buttons/CourseSentimentButton.svelte";

  function shareStatusChange() {
    tutorsConnectService.toggleShare();
  }

  function logout() {
    tutorsConnectService.disconnect("/");
  }

  // Ladder change: upstream shows the browser's broken-image box, with a clipped alt text, when the
  // avatar cannot be loaded (offline, or the stand-in GitHub's made-up address). The initial stands in.
  let avatarFailed = $state(false);
  const name = $derived(tutorsId.value?.name || tutorsId.value?.login || "");
</script>

{#snippet menuSelector()}
  <div class="relative">
    <!-- The chip says whether I am sharing, which is a fact about me and belongs on my avatar. The
         count of who else is online is a fact about the course, and badges the course tools row
         that names it. -->
    <span class="presence-chip" class:offline={tutorsId.value?.share !== "true"}>
      {#if tutorsId.value?.share === "true"}
        <Icon icon="lucide:check" color="var(--ui-on-brand)" height="14" />
      {:else}
        <Icon icon="lucide:minus" color="var(--ui-on-brand)" height="14" />
      {/if}
    </span>
    <div class="flex h-11 w-11 items-center">
      {#if tutorsId.value?.image && !avatarFailed}
        <img class="h-11 w-11 rounded-full border border-[var(--ui-border)]" src={tutorsId.value.image} alt={name} onerror={() => (avatarFailed = true)} />
      {:else}
        <span role="img" aria-label={name} class="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--ui-border)] bg-[var(--ui-surface)] font-semibold">{name.slice(0, 1).toUpperCase()}</span>
      {/if}
    </div>
  </div>
{/snippet}

{#snippet menuContent()}
  <p class="menu-name">{tutorsId.value?.name || tutorsId.value?.login}</p>
  <ul class="space-y-1">
    <!-- Presence sharing is one consent for the whole profile, not a per-course setting, so it is
         offered off a course too: a privacy control a reader can only reach from some pages is not
         a control they can rely on. -->
    {#if tutorsId.value?.share === "true"}
      <MenuItem text={`${t("menu.sharePresence")} · On`} type="online" onClick={shareStatusChange} />
      <!-- The sentiment travels with the reader, not with a course: it is one field of the profile,
           shown wherever presence shows them, so it sits beside the consent that publishes it. -->
      <li class="option p-0!"><CourseSentimentButton variant="menu" /></li>
    {:else}
      <MenuItem text={`${t("menu.sharePresence")} · Off`} type="offline" onClick={shareStatusChange} />
    {/if}
    <hr />
    <MenuItem link="https://github.com/{tutorsId.value?.login}" text={t("menu.githubProfile")} type="github" targetStr="_blank" />
    <MenuItem text={t("menu.disconnect")} type="logout" onClick={logout} />
  </ul>
{/snippet}

<div data-tour="profile">
  <Menu {menuSelector} {menuContent} ariaLabel={t("menu.profile")} />
</div>

<style>
  .option :global([data-scope="popover"][data-part="trigger"]) { width: 100%; }
  .presence-chip { position: absolute; right: -5px; bottom: -5px; z-index: 1; display: flex; align-items: center; justify-content: center; width: 22px; height: 22px; border: 2px solid var(--ui-surface); border-radius: 999px; background: var(--ui-brand); color: var(--ui-on-brand); }
  .presence-chip.offline { background: var(--ui-danger); }
</style>
