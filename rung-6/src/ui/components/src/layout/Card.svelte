<script lang="ts" module>
  /**
   * The colour a learning object's type is drawn in: a saturated accent for its border and type icon,
   * and a pastel for its fill. These are the colours Tutors has used for its cards since the start.
   *
   * Upstream this table lives in `@tutors/themes` (lo-colours.ts), because two packages draw cards
   * there: this one, and the course navigation's card for whatever is open. On this rung only this
   * component draws a card, so the table sits beside it; it moves to the themes package when the
   * second card arrives with the course navigation (rung 6).
   */
  const loTypeColours: Record<string, { border: string; background: string }> = {
    course: { border: "#37919b", background: "#d3ecee" },
    topic: { border: "#53a878", background: "#d9eee0" },
    talk: { border: "#cb9d00", background: "#f4ecce" },
    paneltalk: { border: "#cb9d00", background: "#f4ecce" },
    reference: { border: "#37919b", background: "#d3ecee" },
    lab: { border: "#d00034", background: "#fcd6d8" },
    archive: { border: "#d00034", background: "#fcd6d8" },
    panelvideo: { border: "#ff0032", background: "#ffd6dd" },
    video: { border: "#ff0032", background: "#ffd6dd" },
    github: { border: "#cb9d00", background: "#f4ecce" },
    web: { border: "#008c8f", background: "#d6e9e9" },
    note: { border: "#53a878", background: "#d9eee0" },
    tutorial: { border: "#008c8f", background: "#d6e9e9" },
    podcast: { border: "#008c8f", background: "#d6e9e9" },
    notebook: { border: "#557927", background: "#d9eee0" },
    quiz: { border: "#6366f1", background: "#e0e7ff" }
  };

  /** A type with no colour of its own is drawn in the course's, which is what has always happened. */
  function loTypeColour(type: string | undefined): { border: string; background: string } {
    const colour = loTypeColours[type ?? ""] ?? loTypeColours.course;
    // Pastel backgrounds would wash out on a dark surface, so dark mode darkens them first.
    return { border: colour.border, background: `light-dark(${colour.background}, color-mix(in srgb, ${colour.background} 35%, black))` };
  }

  /** What a card shows. Upstream this type is `CardDetails` in `@tutors/themes`. */
  export interface CardDetails {
    route: string;
    title?: string;
    type: string;
    summary?: string;
    icon?: { type: string; color: string };
    img?: string;
    video?: string;
  }
</script>

<script lang="ts">
  import Icon, { getIcon } from "@tutors/ui-primitives/components/Icon.svelte";
  import { currentCourse } from "@tutors/runes";
  import { sanitizeHtml } from "@tutors/ui-primitives/utils/sanitize";
  import Image from "@tutors/ui-primitives/components/Image.svelte";

  /**
   * One learning object as a card on the canvas, linking to its own page.
   *
   * Lifted from the mono-repo and trimmed of what needs an account: the locked state and its
   * Unlock button (rung 7), and the student card the live views draw (rung 8).
   */
  let { cardDetails }: { cardDetails: CardDetails } = $props();

  function plainFromSummary(html: string | undefined): string {
    if (!html) return "";
    return html.replace(/<[^>]*>/g, "").trim();
  }

  const target = $derived(["web", "github"].includes(cardDetails.type) && cardDetails.route.startsWith("http") ? "_blank" : "");
  const route = $derived(cardDetails.type === "video" ? (cardDetails.video || cardDetails.route) : cardDetails.route);
  const hideVideoIcon = $derived(currentCourse.value?.areVideosHidden);
  const cardColour = $derived(loTypeColour(cardDetails.type));
</script>

<!-- data-lo-type is what the guided tour reads: it walks the distinct types on the canvas and explains
     each one, so the type has to be in the DOM and not only in the icon it picks. -->
<article data-testid="card" data-lo-type={cardDetails.type} style:--resource-accent={cardColour.border} style:--resource-background={cardColour.background} class="resource-card ui-lift">
  <div class="resource-body">
  <a class="resource-link" href={route} target={target || undefined} rel={target === "_blank" ? "noopener noreferrer" : undefined}>
    <div class="resource-heading">
      <h3>{cardDetails.title}</h3>
      <span class="resource-type" title={cardDetails.type}>
        <Icon icon={getIcon(cardDetails.type).type} color="var(--resource-accent)" height="30" />
        <span class="visually-hidden">{cardDetails.type}</span>
      </span>
    </div>
    <Image lo={cardDetails as never} />
  </a>
  {#if cardDetails.summary}
    <div class="resource-summary" title={plainFromSummary(cardDetails.summary)}>{@html sanitizeHtml(cardDetails.summary ?? "")}</div>
  {/if}
  {#if cardDetails.video && cardDetails.type !== "video" && !hideVideoIcon}
    <a class="companion-video" href={cardDetails.video} aria-label={`Video: ${cardDetails.title}`}><Icon type="video" height="18" />Video</a>
  {/if}
  </div>
</article>
<style>
  /* The type colour bands the top and bottom edges, like the original playing cards. */
  /* The card is a fixed --card-height, laid out as a column: the artwork gives up height (see below) so the
     title, summary and the bottom padding always fit, and nothing is clipped against the colour band. */
  .resource-card { position: relative; display: flex; flex-direction: column; height: 100%; overflow: hidden; min-width: 0; padding: var(--space-5); background: color-mix(in srgb, var(--resource-background) 72%, var(--ui-surface)); border: 1px solid var(--resource-accent); border-block-width: 8px; border-radius: var(--radius-panel); transition: background-color 150ms, border-color 150ms, transform 180ms ease-out; }
  .resource-body { display: flex; flex: 1 1 auto; min-height: 0; flex-direction: column; }
  .resource-card:has(.resource-link:hover) { background: color-mix(in srgb, var(--resource-background) 86%, var(--ui-surface)); }
  .resource-link { display: flex; flex: 1 1 auto; min-height: 0; flex-direction: column; gap: var(--space-4); color: var(--ui-ink); text-decoration: none; }
  .resource-link::after { content: ""; position: absolute; inset: 0; border-radius: inherit; }
  .resource-link:focus-visible { outline: none; }
  .resource-card:has(.resource-link:focus-visible) { outline: 3px solid var(--ui-focus); outline-offset: 3px; }
  .resource-heading { display: flex; flex: none; min-width: 0; align-items: flex-start; justify-content: space-between; gap: var(--space-3); }
  /* Titles and summaries clamp (2 and 3 lines) so one long summary cannot stretch every card on the page. */
  h3 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: var(--font-size-19); line-height: var(--leading-ui); font-weight: var(--weight-semibold); overflow-wrap: anywhere; }
  .resource-type { display: inline-flex; flex-shrink: 0; align-items: center; color: var(--resource-accent); }
  .visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
  .resource-summary { flex: none; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; margin-top: var(--space-4); text-align: center; font-size: var(--font-label); line-height: var(--ui-summary-leading); color: var(--ui-muted); overflow-wrap: anywhere; }
  .resource-summary :global(a), .companion-video { position: relative; z-index: 1; }
  .companion-video { display: inline-flex; align-items: center; min-height: 44px; gap: var(--space-2); margin-top: var(--space-2); font-size: var(--font-label); color: var(--ui-brand); }
  /* The artwork takes whatever height the title and summary leave, up to --card-artwork (tuned in
     paper-tokens.css) and never below 80px: a one-line title gets the full picture, a two-line title with
     a three-line summary gets a smaller one, and the text keeps its padding either way. */
  .resource-card :global(.lo-artwork) { flex: 1 1 0; align-self: center; width: min(var(--card-artwork), 100%); height: auto; min-height: 80px; max-height: var(--card-artwork); }
  .resource-card :global(.lo-artwork svg) { width: 100%; height: 100%; }
  /* Phones: the compact card (two a row, or one below 390px - paper-ui.css) - tighter padding, bands and
     type, a smaller type icon and a two-line summary, so the compact box in paper-tokens.css never clips. */
  @media (max-width: 767px) {
    .resource-card { padding: var(--space-3); border-block-width: 6px; }
    .resource-link { gap: var(--space-3); }
    .resource-heading { gap: var(--space-2); }
    h3 { font-size: var(--font-body); }
    .resource-type :global(svg) { width: 24px; height: 24px; }
    .resource-card :global(.lo-artwork) { min-height: 64px; }
    .resource-summary { margin-top: var(--space-2); font-size: var(--font-label); -webkit-line-clamp: 2; }
    .companion-video { margin-top: 0; }
  }
</style>
