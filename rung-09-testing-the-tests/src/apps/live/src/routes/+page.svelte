<script lang="ts">
  /**
   * Tutors Live's landing page: every course being read now, every student reading, and the students
   * grouped by course. Fed by the platform feed (liveService), over Realtime while a broker is there
   * and from stored activity while it is not. Lifted from the mono-repo.
   */
  import { onMount } from "svelte";
  import { t } from "@tutors/i18n";
  import { liveService } from "@tutors/community";
  import Courses from "@tutors/ui-components/time/Courses.svelte";
  import CoursesGroup from "@tutors/ui-components/time/CoursesGroup.svelte";
  import Students from "@tutors/ui-components/time/Students.svelte";
  import { Tabs } from "@skeletonlabs/skeleton-svelte";

  onMount(() => {
    liveService.startGlobalPresenceService();
    return () => liveService.stopGlobalPresenceService();
  });
</script>

<div class="ui-page">
  <header class="live-header">
    <p class="ui-eyebrow">{t("home.live")}</p>
    <h1 class="ui-title">Tutors Live</h1>
    <p class="ui-muted">{t("live.summary")}</p>
  </header>
  <Tabs defaultValue="Courses">
    <Tabs.List>
      <Tabs.Trigger value="Courses">{t("live.courses")} ({liveService.coursesOnline.value.length})</Tabs.Trigger>
      <Tabs.Trigger value="Students">{t("live.students")} ({liveService.studentsOnline.value.length})</Tabs.Trigger>
      <Tabs.Trigger value="Groups">{t("live.groups")}</Tabs.Trigger>
      <Tabs.Indicator />
    </Tabs.List>
    <!-- Ladder change: a heading between the page's title and each tab's cards, as every page of cards
         has from rung 6 (the Groups tab heads each group itself). -->
    <Tabs.Content value="Courses"><h2 class="sr-only">{t("live.courses")}</h2><Courses /></Tabs.Content>
    <Tabs.Content value="Students"><h2 class="sr-only">{t("live.students")}</h2><Students /></Tabs.Content>
    <Tabs.Content value="Groups"><CoursesGroup /></Tabs.Content>
  </Tabs>
</div>

<style>
  .live-header { margin-bottom: var(--space-8); }
  .live-header .ui-title, .live-header .ui-muted { margin-top: var(--space-2); }
</style>
