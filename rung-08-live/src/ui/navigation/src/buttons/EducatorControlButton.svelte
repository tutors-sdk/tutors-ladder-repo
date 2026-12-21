<script lang="ts">
  import { currentCourse, contentLocks } from "@tutors/runes";
  import { rbacService } from "@tutors/rbac";
  import Icon from "@tutors/ui-primitives/components/Icon.svelte";
  import Sidebar from "@tutors/ui-primitives/components/Sidebar.svelte";
  import { t } from "@tutors/i18n";
  import { Tabs, Switch } from "@skeletonlabs/skeleton-svelte";
  import type { Lo, Composite } from "@tutors/model";
  import { reportLockChange } from "./lock-change.ts";

  // Administration only: the course summary is its own Course Info row in the same menu, so this
  // panel no longer carries a copy of it and opens on Content Locks. Mount it for educators only -
  // it reads the course's locks on mount, which a student has no business asking for.
  //
  // Hiding the panel from students is a courtesy, not the protection: every switch here asks the
  // reader's server, which checks the signed-in educator against the course's own list (`@rule-0034`).
  //
  // Lifted from the mono-repo and trimmed. Upstream the Enrollment tab also exports a draft
  // enrollment.yaml from recorded visits and syncs Moodle assignments, and the Locks tab can show
  // locked content to students greyed out; the first two serve Tutors Time (rung 10) and the third
  // refines the lock without changing who may set it. Ladder change: upstream labels a few headings
  // and an empty state in English only; here every word comes from the catalogue.
  let { labelled = false } = $props();

  const course = $derived(currentCourse.value);
  const enrollment = $derived(course?.enrollment);
  type LockGroup = { title?: string; los: Lo[] };

  const lockGroups = $derived.by((): LockGroup[] => {
    const los = course?.los ?? [];
    const hasUnits = los.some((lo) => lo.type === "unit" || lo.type === "side");
    if (!hasUnits) return [{ los }];
    return los
      .filter((lo) => lo.type === "unit" || lo.type === "side")
      .map((unit) => ({
        title: unit.title,
        los: (unit as Composite).los ?? []
      }));
  });

  $effect(() => {
    if (course?.courseId) {
      rbacService.loadContentLocks(course.courseId);
    }
  });
</script>

{#snippet menuSelector()}
  <div class="nav-row" data-tour="educator-control">
    <Icon type="educator" tip={t("lecturer.panel.tip")} height="20" />
    {#if labelled}<span>{t("lecturer.panel.title")}</span>{/if}
  </div>
{/snippet}

{#snippet sidebarContent()}
  <Tabs defaultValue="locks">
    <Tabs.List>
      <Tabs.Trigger value="locks">{t("lecturer.locks.title")}</Tabs.Trigger>
      <Tabs.Trigger value="enrollment">{t("lecturer.enrollment.title")}</Tabs.Trigger>
      <Tabs.Trigger value="access">{t("lecturer.access.title")}</Tabs.Trigger>
      <Tabs.Indicator />
    </Tabs.List>

    <Tabs.Content value="locks">
      <div class="space-y-1 p-2">
        {#if rbacService.locksSavedLocally}<p role="status" class="ui-muted info-text">{t("lecturer.locks.localOnly")}</p>{/if}
        {#if lockGroups.length === 0 || lockGroups.every((g) => g.los.length === 0)}
          <p class="ui-muted info-text">{t("lecturer.locks.empty")}</p>
        {:else}
          {#each lockGroups as group}
            {#if group.title}
              <h4 class="ui-eyebrow mt-2 mb-1">{group.title}</h4>
            {/if}
            {#each group.los as lo}
              <div class="info-row flex items-center justify-between">
                <span class="flex items-center gap-2 overflow-hidden">
                  <Icon type={lo.type} height="20" />
                  <span class="truncate info-text">{lo.title}</span>
                </span>
                <Switch
                  aria-label={`${t("lecturer.locks.lock")} ${lo.title}`}
                  name="lock-{lo.route}"
                  checked={contentLocks.value.get(lo.route) ?? false}
                  disabled={rbacService.isLockPending(lo.route)}
                  onCheckedChange={(details) => reportLockChange(rbacService.toggleContentLock(lo.route, details.checked))}
                >
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <Switch.HiddenInput />
                </Switch>
              </div>
            {/each}
          {/each}
        {/if}
      </div>
    </Tabs.Content>

    <Tabs.Content value="enrollment">
      <div class="space-y-3 p-2">
        {#if enrollment?.educators && enrollment.educators.length > 0}
          <div>
            <h4 class="info-heading">{t("lecturer.access.lecturers")}</h4>
            <ul class="space-y-1">
              {#each enrollment.educators as user}
                <li class="info-row info-text flex items-center gap-2">
                  <Icon type="github" height="16" />
                  {user}
                </li>
              {/each}
            </ul>
          </div>
        {/if}

        {#if enrollment?.whitelist && enrollment.whitelist.length > 0}
          <div class="info-divider">
            <h4 class="info-heading">{t("lecturer.enrollment.whitelist")}</h4>
            <ul class="space-y-1">
              {#each enrollment.whitelist as user}
                <li class="info-row info-text flex items-center gap-2">
                  <Icon type="github" height="16" />
                  {user}
                </li>
              {/each}
            </ul>
          </div>
        {/if}

        {#if enrollment?.students && enrollment.students.length > 0}
          <div class="info-divider">
            <h4 class="info-heading">{t("lecturer.enrollment.students")}</h4>
            <ul class="space-y-1">
              {#each enrollment.students as student}
                <li class="info-row info-text flex items-center gap-2">
                  <Icon type="github" height="16" />
                  <span>{student.name}</span>
                  <span class="ui-muted">({student.id})</span>
                </li>
              {/each}
            </ul>
          </div>
        {/if}

        {#if !enrollment}
          <p class="ui-muted info-text">{t("lecturer.enrollment.empty")}</p>
        {/if}
      </div>
    </Tabs.Content>

    <Tabs.Content value="access">
      <div class="space-y-2 p-2 text-sm">
        <div><strong>{t("lecturer.access.authLevel")}:</strong> {course?.authLevel ?? 0}</div>
        {#if enrollment?.educators && enrollment.educators.length > 0}
          <div>
            <strong>{t("lecturer.access.lecturers")}:</strong>
            <ul class="list-inside list-disc">
              {#each enrollment.educators as educator}
                <li>{educator}</li>
              {/each}
            </ul>
          </div>
        {/if}
      </div>
    </Tabs.Content>
  </Tabs>
{/snippet}

<Sidebar presentation="drawer" title={t("lecturer.panel.title")} {menuSelector} {sidebarContent} width="w-2xl" ariaLabel={t("lecturer.panel.tip")} />
<style>
  .info-text { font-size: var(--font-label); }
  .info-heading { margin-bottom: var(--space-1); font-size: var(--font-label); font-weight: var(--weight-medium); }
  .info-row { padding: var(--space-2); border-radius: var(--radius-control); }
  .info-row:hover { background: var(--ui-selected); }
  .info-divider { padding-top: var(--space-2); border-top: 1px solid var(--ui-border); }
</style>
