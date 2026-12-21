<script lang="ts">
  import type { NotebookCell } from "@tutors/model";
  import { sanitizeHtml } from "@tutors/ui-primitives/utils/sanitize";

  /**
   * An exercise: a code cell tagged `exercise`, for the student to work on.
   *
   * Ladder change: upstream draws the exercise in a CodeMirror editor with a Run button that loads
   * Python (Pyodide) from a CDN and runs it in the page. The ladder shows notebooks and runs nothing,
   * so the exercise's code is drawn as a code cell draws it, under the same label.
   */
  interface Props {
    cell: NotebookCell;
  }
  let { cell }: Props = $props();
</script>

<div class="exercise-cell">
  <div class="flex items-center gap-2 px-4 py-1.5 border-b" style="background-color: var(--ui-selected); border-color: var(--ui-border);">
    <span class="ui-eyebrow">Exercise</span>
  </div>
  <div class="flex">
    <div class="flex-shrink-0 w-14 pt-3 text-right pr-2 font-mono text-xs ui-muted select-none">
      [{cell.executionCount ?? " "}]:
    </div>
    <div class="flex-1 min-w-0 overflow-x-auto">
      <div class="notebook-code-source prose dark:prose-invert prose-pre:overflow-x-auto max-w-none">
        {@html sanitizeHtml(cell.sourceHtml ?? "")}
      </div>
    </div>
  </div>
</div>
