<script lang="ts" module>
  /**
   * The icon each learning-object type, and each control, is drawn with: the Heroicons set from the
   * mono-repo's theme registry (`@tutors/themes`, hero-icons.ts), trimmed to the names this reader
   * draws. Upstream the registry belongs to the theme service, which can swap the whole set for
   * another (Fluent, festive); choosing an icon set is a setting, and settings arrive on rung 6.
   */
  const icons: Record<string, { type: string; color: string }> = {
    course: { type: "heroicons-outline:book-open", color: "primary" },
    topic: { type: "heroicons-outline:view-boards", color: "primary" },
    unit: { type: "heroicons-outline:collection", color: "success" },
    side: { type: "heroicons-outline:collection", color: "success" },
    talk: { type: "heroicons-outline:presentation-chart-bar", color: "primary" },
    reference: { type: "heroicons-outline:document-duplicate", color: "warning" },
    lab: { type: "heroicons-outline:beaker", color: "success" },
    archive: { type: "heroicons-outline:archive", color: "primary" },
    web: { type: "heroicons-outline:bookmark", color: "primary" },
    github: { type: "heroicons-outline:terminal", color: "warning" },
    panelvideo: { type: "heroicons-outline:play", color: "error" },
    video: { type: "heroicons-outline:play", color: "error" },
    paneltalk: { type: "heroicons-outline:presentation-chart-bar", color: "primary" },
    note: { type: "heroicons:document-text", color: "warning" },
    panelnote: { type: "heroicons:document-text", color: "warning" },
    podcast: { type: "heroicons-outline:speaker-wave", color: "primary" },
    tutorial: { type: "heroicons-outline:document-text", color: "primary" },
    notebook: { type: "simple-icons:jupyter", color: "success" },
    quiz: { type: "heroicons:question-mark-circle", color: "primary" },
    whiteboard: { type: "heroicons-outline:pencil-square", color: "primary" },

    // pdf reader icons
    left: { type: "heroicons-outline:arrow-left", color: "success" },
    right: { type: "heroicons-outline:arrow-right", color: "success" },
    rotate: { type: "heroicons-outline:refresh", color: "success" },
    download: { type: "heroicons-outline:arrow-down", color: "success" }
  };

  /** The icon for a type, falling back to the course's, as the theme service does. */
  export function getIcon(type: string): { type: string; color: string } {
    return icons[type] ?? icons.course;
  }
</script>

<script lang="ts">
  import Icon from "@iconify/svelte";
  import { Portal, Tooltip } from "@skeletonlabs/skeleton-svelte";

  interface Props {
    type?: string;
    icon?: string;
    color?: string;
    link?: string;
    target?: string;
    width?: string;
    height?: string;
    tip?: string;
    text?: string;
    ariaLabel?: string;
  }

  let { type = "", icon = "", color = "", link = "", target = "", width = "", height = "20", tip = $bindable(""), text = "", ariaLabel = "" }: Props = $props();

  if (target === "_blank") {
    tip = `${tip} (opens in a new Window)`;
  }

  const colorMap: Record<string, string> = {
    primary: "var(--color-primary-500)",
    secondary: "var(--color-secondary-500)",
    tertiary: "var(--color-tertiary-500)",
    info: "var(--color-primary-500)",
    success: "var(--color-success-500)",
    warning: "var(--color-warning-500)",
    error: "var(--color-error-500)",
    surface: "var(--color-surface-500)"
  };

  function legacyIconColour(colourInput: string) {
    return colorMap[colourInput] || "var(--color-primary-500)";
  }
</script>

{#snippet displayIcon()}
  {#if type}
    {#if link}
      <a class="icon-link" {target} href={link} aria-label={ariaLabel || tip || undefined} rel={target === "_blank" ? "noopener noreferrer" : undefined}>
        <Icon icon={getIcon(type).type} color={legacyIconColour(getIcon(type).color)} {width} {height} aria-hidden="true" />
        {text}
      </a>
    {:else}
      <Icon icon={getIcon(type).type} color={legacyIconColour(getIcon(type).color)} {width} {height} />
    {/if}
  {:else if link}
    <a {target} href={link} aria-label={ariaLabel || tip || undefined} rel={target === "_blank" ? "noopener noreferrer" : undefined}>
      <Icon {icon} {color} {width} {height} aria-hidden="true" />
    </a>
  {:else}
    <Icon {icon} {color} {width} {height} />
  {/if}
{/snippet}

{#snippet tooltipTrigger(attrs: Record<string, unknown>)}
  <span {...attrs}>
    {@render displayIcon()}
  </span>
{/snippet}

{#if tip}
  <Tooltip>
    <Tooltip.Trigger element={tooltipTrigger} />
    <Portal>
      <Tooltip.Positioner>
        <Tooltip.Content class="paper-tooltip">
          {tip}
        </Tooltip.Content>
      </Tooltip.Positioner>
    </Portal>
  </Tooltip>
{:else}
  {@render displayIcon()}
{/if}

<style>
  .icon-link { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 44px; padding: var(--space-2); border-radius: var(--radius-control); color: var(--ui-ink); }
  .icon-link:hover { background: var(--ui-selected); }
  :global(.paper-tooltip) { z-index: 9999; max-width: 28rem; padding: var(--space-2) var(--space-3); border: 1px solid var(--ui-border); border-radius: var(--radius-control); background: var(--ui-surface); color: var(--ui-ink); font-size: var(--font-label); box-shadow: 0 12px 32px #0000001a; }
</style>
