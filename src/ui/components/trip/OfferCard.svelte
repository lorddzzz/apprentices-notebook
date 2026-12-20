<script lang="ts">
  import { RUNES } from '$data';
  import type { LootItem } from '$engine';
  import { lootLine } from '../../../app/describe';
  import { cardPlan } from '../../../app/lootviews';
  import ArtImage from '../../art/ArtImage.svelte';
  import { type ArtId, artUrl } from '../../art/registry';
  import { FALLBACK_CARD, offerCardFor } from '../../districts';
  import { METHOD_ART } from '../../runeArt';
  import RuneGlyph from '../RuneGlyph.svelte';
  import SolventIcon from '../SolventIcon.svelte';

  /**
   * UT-7, tightened by UF-7. The offer card's shell: 76 px baseline, sized to content (never stretched), the find's
   * art on the left (the vector mark until the raster ships), its words on the right. A chosen
   * card has its own cue (amber edge and a check); the gold ribbon is only for a find the
   * notebook does not have (UT-D2), pinned across the top border like a tab. A district's registered card body is hosted unchanged.
   */
  interface Props {
    item: LootItem;
    selected: boolean;
    /** Taken finds (the Crossroads list) can't be tapped. */
    onselect?: () => void;
    /** The notebook does not have this find yet (`offerNovelty`). */
    isNew?: boolean;
    testid?: string;
  }

  let { item, selected, onselect, isNew = false, testid }: Props = $props();

  // Core kinds draw themselves; other kinds go through their registered card, else the fallback (DK-12).
  const plan = $derived(cardPlan(item));
  const Body = $derived(
    plan.how === 'key' ? (offerCardFor(plan.key) ?? FALLBACK_CARD) : FALLBACK_CARD,
  );
  const line = $derived(plan.how === 'core' ? lootLine(item) : { title: '', text: '' });

  const ART_KINDS: ReadonlySet<string> = new Set([
    'rune',
    'method',
    'ink',
    'solvent',
    'vellum',
    'doorway',
  ]);
  const artId = $derived(ART_KINDS.has(item.kind) ? (`finds/shared/${item.kind}-a` as ArtId) : null);
  // A rune or method is told apart by its own mark, drawn on the painted page (the page alone says nothing).
  const plated = $derived(
    (item.kind === 'rune' || item.kind === 'method') && artId !== null && artUrl(artId) !== null,
  );
  const tint = 'var(--ink-faint)';
</script>

{#snippet mark()}
  {#if item.kind === 'rune'}
    <RuneGlyph rune={item.rune} dir={RUNES[item.rune].arrow ? 'right' : undefined} size={44} />
  {:else if item.kind === 'method'}
    <svg width="44" height="44" viewBox="0 0 24 24" role="img" aria-label="A method page">
      <path d={METHOD_ART[item.method]} fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  {/if}
{/snippet}

{#snippet vector()}
  {#if item.kind === 'rune'}
    <RuneGlyph rune={item.rune} dir={RUNES[item.rune].arrow ? 'right' : undefined} size={52} />
  {:else if item.kind === 'ink'}
    <svg width="52" height="52" viewBox="0 0 40 40" role="img" aria-label="Ink">
      <circle cx="20" cy="20" r="16.5" fill="var(--parchment)" stroke={tint} stroke-width="2.5" />
      <path d="M20 8c4 6 7 9.5 7 14a7 7 0 0 1-14 0c0-4.500 3-8 7-14z" fill="var(--m-ink)" />
    </svg>
  {:else if item.kind === 'solvent'}
    <SolventIcon solvent={item.solvent} size={44} />
  {:else if item.kind === 'method'}
    <svg width="52" height="52" viewBox="0 0 40 40" role="img" aria-label="A method page">
      <circle cx="20" cy="20" r="16.5" fill="var(--parchment)" stroke="var(--ink)" stroke-width="2.5" />
      <g transform="translate(20 20) scale(0.7) translate(-12 -12)">
        <path d={METHOD_ART[item.method]} fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      </g>
    </svg>
  {:else if item.kind === 'doorway'}
    <svg width="52" height="52" viewBox="0 0 40 40" role="img" aria-label="A quiet doorway">
      <circle cx="20" cy="20" r="16.5" fill="var(--parchment)" stroke="var(--ink)" stroke-width="2.5" />
      <path d="M13 31V18a7 7 0 0 1 14 0v13z" fill="var(--wood-dark)" stroke="var(--wood-deep)" stroke-width="1.5" />
      <circle cx="23.5" cy="24.5" r="1.2" fill="var(--lamp)" />
    </svg>
  {:else if item.kind === 'key'}
    <svg width="52" height="52" viewBox="0 0 40 40" role="img" aria-label="A key">
      <circle cx="20" cy="20" r="16.5" fill="var(--parchment)" stroke="var(--ink)" stroke-width="2.5" />
      <circle cx="14.500" cy="17" r="4.500" fill="none" stroke="var(--ink)" stroke-width="2.500" />
      <path d="M18.500 20.500L29 31M25 27l3-3M28 30l3-3" fill="none" stroke="var(--ink)" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  {:else}
    <svg width="52" height="52" viewBox="0 0 40 40" role="img" aria-label="Vellum">
      <rect x="7" y="5" width="26" height="30" rx="2" fill="var(--parchment)" stroke="var(--ink)" stroke-width="2" />
      <path d="M12 13h16M12 19h16M12 25h10" stroke="var(--ink-soft)" stroke-width="2" stroke-linecap="round" />
    </svg>
  {/if}
{/snippet}

<button
  type="button"
  class="card"
  class:selected
  aria-pressed={selected}
  disabled={!onselect}
  onclick={onselect}
  data-new={isNew ? '' : undefined}
  data-testid={testid}
>
  {#if isNew}<span class="ribbon" data-testid="offer-new">New</span>{/if}
  {#if selected}<span class="check" aria-hidden="true">✓</span>{/if}
  {#if plan.how !== 'core'}
    <Body {item} />
  {:else}
    <span class="art">
      {#if artId}
        <ArtImage id={artId} fallback={vector} />
        {#if plated}<span class="mark" data-testid="offer-mark">{@render mark()}</span>{/if}
      {:else}
        {@render vector()}
      {/if}
    </span>
    <span class="words">
      <span class="title">{line.title}</span>
      <span class="text">{line.text}</span>
    </span>
  {/if}
</button>

<style>
  .card {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 76px;
    padding: 6px var(--space-3);
    border: 2px solid var(--parchment-deep);
    border-radius: var(--radius);
    background: var(--parchment);
    box-shadow: var(--shadow-1);
    color: var(--ink);
    font-family: var(--font-serif);
    text-align: left;
    cursor: pointer;
  }
  .card:disabled {
    cursor: default;
  }
  .card:focus-visible {
    outline: 3px solid var(--select);
    outline-offset: 2px;
  }
  .selected {
    border-color: var(--select);
    background: color-mix(in srgb, var(--select) 16%, var(--parchment));
    box-shadow: 0 0 0 2px var(--select);
  }
  .check {
    position: absolute;
    top: var(--space-2);
    right: var(--space-2);
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--select);
    color: var(--ink);
    font-size: var(--type-sm);
    font-weight: bold;
    line-height: 1;
  }
  .ribbon {
    position: absolute;
    /* Straddles the top border (2 px) so it costs no card height. */
    top: -7px;
    left: var(--space-3);
    padding: 0 var(--space-2) 1px;
    border-radius: var(--radius);
    box-shadow: var(--shadow-1);
    background: var(--gold);
    color: var(--ink);
    font-size: var(--type-xs);
    font-variant-caps: all-small-caps;
    letter-spacing: 0.08em;
    line-height: 1.3;
  }
  .art {
    position: relative;
    display: grid;
    place-items: center;
    flex: none;
    width: 64px;
    height: 64px;
  }
  /* The item's own glyph, centred on the painted page. */
  .mark {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  .art :global(img) {
    width: 64px;
    height: 64px;
    object-fit: contain;
  }
  .words {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding-right: var(--space-4);
  }
  .title {
    font-size: 18px;
    line-height: 1.2;
  }
  .text {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 13px;
    line-height: 1.2;
    color: var(--ink-soft);
  }
</style>
