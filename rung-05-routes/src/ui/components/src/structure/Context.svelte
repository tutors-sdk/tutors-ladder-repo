<script lang="ts">
  import type { Lo } from "@tutors/model";
  import type { Snippet } from "svelte";
  import SecondaryNavigator from "@tutors/ui-navigators/SecondaryNavigator.svelte";
  let { children, lo }: { children: Snippet; lo: Lo } = $props();
</script>
<SecondaryNavigator {lo} parentCourse={lo?.parentCourse?.properties?.parent} />
<div class="reader-content">
  <!-- No heading here: upstream the course navigation's card names the resource, pictures it and
       summarises it (#399). Until that arrives (rung 6) the breadcrumbs above end in its name. -->
  {@render children()}
</div>
<style>
  .reader-content { padding-top: 0; }
</style>
