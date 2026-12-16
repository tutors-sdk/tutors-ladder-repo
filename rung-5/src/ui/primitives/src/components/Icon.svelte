<script lang="ts">
  import Iconify from "@iconify/svelte";

  interface Props { type?: string; icon?: string; color?: string; width?: string; height?: string; ariaLabel?: string }
  let { type = "", icon = "", color = "", width = "", height = "20", ariaLabel = "" }: Props = $props();

  // The home-page subset of the mono repo's theme icon registry.
  const icons: Record<string, string> = {
    course: "heroicons-outline:book-open", topic: "heroicons-outline:view-boards",
    unit: "heroicons-outline:collection", side: "heroicons-outline:collection",
    talk: "heroicons-outline:presentation-chart-bar", reference: "heroicons-outline:document-duplicate",
    lab: "heroicons-outline:beaker", archive: "heroicons-outline:archive",
    web: "heroicons-outline:bookmark", github: "heroicons-outline:terminal",
    panelvideo: "heroicons-outline:play", video: "heroicons-outline:play",
    paneltalk: "heroicons-outline:presentation-chart-bar", note: "heroicons:document-text",
    notebook: "simple-icons:jupyter", quiz: "heroicons:question-mark-circle",
    tutorial: "heroicons-outline:document-text", podcast: "heroicons-outline:speaker-wave"
  };
  const colorMap: Record<string, string> = {
    primary: "var(--color-primary-500)", secondary: "var(--color-secondary-500)",
    tertiary: "var(--color-tertiary-500)", success: "var(--color-success-500)",
    warning: "var(--color-warning-500)", error: "var(--color-error-500)", surface: "var(--color-surface-500)"
  };
  const resolvedIcon = $derived(icon || icons[type] || icons.course);
  const resolvedColor = $derived(colorMap[color] || color || "var(--color-primary-500)");
</script>

<Iconify icon={resolvedIcon} color={resolvedColor} {width} {height} aria-label={ariaLabel || undefined} />
