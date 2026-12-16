<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Course } from "@tutors/model";
  import TutorsShell from "@tutors/ui-navigators/TutorsShell.svelte";

  let { children, data }: { children: Snippet; data: { course: Course } } = $props();
</script>

<TutorsShell course={data.course}>
  {@render children()}
</TutorsShell>
