<script lang="ts">
  import Composite from "@tutors/ui-components/learning-objects/structure/Composite.svelte";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();
</script>

<Composite composite={data.course} />
