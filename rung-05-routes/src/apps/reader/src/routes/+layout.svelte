<!-- The stylesheet enters here, once, for every route. Nothing about the course is decided in this file. -->
<script lang="ts">
  import "../app.css";

  const { children } = $props();
</script>

{@render children()}
