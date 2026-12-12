<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { APPRENTICE_IDS, APPRENTICES, ENEMIES, ENEMY_IDS } from '$data';
  import type { PaletteEntry, PaletteItem } from '../../../app/lab';
  import { type ArtId, artUrl } from '../../art/registry';
  import { bindLongpress } from '../../attach/longpress';
  import { pieceArtFor } from '../../districts';
  import { TILE_STAMP } from '../board/art';
  import { enemyArtId } from '../board/fightArt';
  import { CELL } from '../board/geometry';
  import PieceGlyph from '../board/PieceGlyph.svelte';
  import ApprenticeToken from '../common/ApprenticeToken.svelte';
  import { swatchMeaning } from './swatchLegend';

  /**
   * Subjects and materials share the board paintings. Keep the original tokens and stamps
   * when a painting is unavailable.
   * DR2-K1: the selected swatch is named under the palette; a long-press (touch), hover or keyboard
   * focus shows a tooltip with its name and, where the data has one, its meaning.
   */
  interface Props {
    selected: PaletteItem;
    onselect: (item: PaletteItem) => void;
    entries: readonly PaletteEntry[];
  }

  let { selected, onselect, entries }: Props = $props();

  const WHO = new Map(APPRENTICE_IDS.map((id) => [APPRENTICES[id].token, APPRENTICES[id]]));
  const FOES = new Map(ENEMY_IDS.map((id) => [ENEMIES[id].token, id]));
  const plinth = artUrl('props/home/subject-plinth');
  const PAINT: Readonly<Record<string, ArtId>> = {
    o: 'tiles/shared/slick-floor',
    i: 'tiles/shared/blot-floor',
    '=': 'tiles/shared/plate-floor',
    '~': 'tiles/shared/cloud',
    '*': 'tiles/shared/fire',
    '@': 'tiles/shared/vent',
    '!': 'tiles/shared/mark-plain',
    h: 'tiles/canals/grate',
    l: 'props/canals/lamp',
    '{stain}': 'tiles/shared/stain',
    '{brand}': 'tiles/shared/brand-cloud',
    '{pool}': 'tiles/shared/pool',
    '{fog}': 'tiles/shared/grease-fog',
    '{skid}': 'tiles/shared/skid-plate',
    '{bank}': 'tiles/shared/bank',
    '{kettle}': 'tiles/shared/kettle',
    '{wall}': 'tiles/shared/wall',
  };
  // Two vector-only units have painted prop equivalents in the drawer.
  function swatchArt(item: string): ArtId | null {
    const who = WHO.get(item);
    if (who) return `units/shared/${who.id}`;
    const foe = FOES.get(item);
    if (foe === 'barge') return 'props/canals/crate';
    if (foe === 'clockSeal') return 'props/inkQuarter/clock';
    return foe ? enemyArtId(foe) : (PAINT[item] ?? null);
  }

  // A swatch's board stamp, by palette token.
  const STAMP: Record<string, string> = {
    o: 'slick',
    i: 'blot',
    '*': 'fire',
    '=': 'plate',
    _: 'drop',
    '@': 'vent',
    l: 'lamp',
    h: 'grate',
    w: 'water',
    '{stain}': 'stain',
    '{pool}': 'pool',
    '{skid}': 'skidPlate',
    '{kettle}': 'kettle',
    '{wall}': 'wall',
  };
  const stampOf = (item: string): { path: string; filled: boolean } | null => {
    const id = STAMP[item] ?? (item.length === 2 && item.startsWith('w') ? 'water' : null);
    return id === null ? null : (TILE_STAMP[id] ?? null);
  };

  // DR1-11: every row shows when the room below allows; otherwise the cap snaps to whole rows
  // (never a half tile) and the palette scrolls. The room is measured from the palette's top to the
  // bottom of its scrolling parent, so Trial (outside the scroller) keeps its place.
  const ROW = 44;
  // The legend line under the palette and its gap are kept out of the room the rows may take.
  const LEGEND = 24;
  const MIN_ROWS = 2;
  const COLUMNS = 8;
  let el = $state<HTMLDivElement>();
  let room = $state<number | null>(null);
  const rowsAll = $derived(Math.ceil(entries.length / COLUMNS));
  const shownRows = $derived(
    room === null ? rowsAll : Math.max(Math.min(MIN_ROWS, rowsAll), Math.min(rowsAll, Math.floor(room / ROW))),
  );

  function scroller(from: HTMLElement): HTMLElement | null {
    for (let n = from.parentElement; n; n = n.parentElement) {
      const o = getComputedStyle(n).overflowY;
      if (o === 'auto' || o === 'scroll') return n;
    }
    return null;
  }
  function measure(box: HTMLElement, parent: HTMLElement): void {
    const top = box.getBoundingClientRect().top - parent.getBoundingClientRect().top + parent.scrollTop;
    // Two px of border and the legend line; the rest is whole rows.
    room = parent.clientHeight - top - 2 - LEGEND;
  }
  onMount(() => {
    const box = el;
    const parent = box ? scroller(box) : null;
    if (!box || !parent || typeof ResizeObserver === 'undefined') return;
    const run = () => measure(box, parent);
    const observer = new ResizeObserver(run);
    observer.observe(parent);
    for (const child of parent.children) observer.observe(child);
    run();
    return () => observer.disconnect();
  });

  // The tooltip: one swatch at a time, shown above it across the palette's width with a caret at the
  // swatch. It lives outside the scrolling palette so the scroll never clips it.
  interface Tip {
    item: string;
    name: string;
    meaning: string | null;
    /** Distance from the legend box's top to the swatch's top, and the swatch's centre from the left. */
    top: number;
    caret: number;
  }
  const HOLD_MS = 1600;
  let wrap = $state<HTMLDivElement>();
  let tip = $state<Tip | null>(null);
  let hideTimer: ReturnType<typeof setTimeout> | null = null;
  const selectedName = $derived(entries.find((e) => e.item === selected)?.name ?? null);

  function hide(): void {
    if (hideTimer !== null) clearTimeout(hideTimer);
    hideTimer = null;
    tip = null;
  }
  function show(entry: PaletteEntry, from: HTMLElement): void {
    if (!wrap) return;
    if (hideTimer !== null) clearTimeout(hideTimer);
    hideTimer = null;
    const box = wrap.getBoundingClientRect();
    const at = from.getBoundingClientRect();
    tip = {
      item: entry.item,
      name: entry.name,
      meaning: swatchMeaning(entry.item),
      top: at.top - box.top,
      caret: Math.min(Math.max(at.left + at.width / 2 - box.left, 12), box.width - 12),
    };
  }
  // A touch hold keeps the tooltip up a moment after the finger lifts, so it can be read.
  const lingerSoon = (): void => {
    if (tip === null) return;
    if (hideTimer !== null) clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, HOLD_MS);
  };
  onDestroy(hide);

  const letterOf = (item: string, name: string): string =>
    (/^[A-Za-z]$/.test(item) ? item : name.trim().charAt(0)).toUpperCase();
</script>

<svelte:window onpointerdown={() => hide()} onkeydown={(e) => e.key === 'Escape' && hide()} />

<div bind:this={wrap} class="legend-wrap">
<!-- biome-ignore lint/a11y/useSemanticElements: a fieldset would drag in browser chrome -->
<div bind:this={el} class="swatches" style:max-height={room === null ? undefined : `${shownRows * ROW + 2}px`} data-testid="palette" role="group" aria-label="Board palette">
  {#each entries as entry (entry.item)}
    {@const item = entry.item}
    {@const name = entry.name}
    {@const piece = entry.piece}
    {@const who = WHO.get(item)}
    {@const foe = FOES.get(item)}
    {@const id = swatchArt(item)}
    {@const paint = id && artUrl(id)}
    {@const Art = piece ? pieceArtFor(piece.art) : undefined}
    {@const stamp = stampOf(item)}
    <button
      type="button"
      class="swatch"
      class:on={selected === item}
      aria-pressed={selected === item}
      aria-label={name}
      aria-describedby={tip?.item === item ? 'swatch-tip' : undefined}
      data-item={item}
      onclick={() => onselect(item)}
      onpointerenter={(e) => e.pointerType === 'mouse' && show(entry, e.currentTarget)}
      onpointerleave={(e) => e.pointerType === 'mouse' && hide()}
      onpointerup={(e) => e.pointerType !== 'mouse' && lingerSoon()}
      onfocus={(e) => e.currentTarget.matches(':focus-visible') && show(entry, e.currentTarget)}
      onblur={() => hide()}
      {@attach (button) => bindLongpress(button, () => show(entry, button))}
    >
      {#if paint}
        {#if who || foe}
          {#if plinth}<img class="plinth" src={plinth} alt="" draggable="false" />{/if}
          <img class="figure" src={paint} alt="" draggable="false" />
        {:else}
          <img width="36" height="36" src={paint} alt="" draggable="false" />
        {/if}
      {:else if who}
        <ApprenticeToken def={who} size={32} />
      {:else if foe}
        <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" data-shape={item === 'b' ? 'square' : 'circle'}>
          {#if item === 'b'}
            <rect x="3" y="3" width="26" height="26" rx="4" fill="var(--enemy)" stroke="var(--ink)" stroke-width="2" />
          {:else}
            <circle cx="16" cy="16" r="13" fill="var(--enemy)" stroke="var(--ink)" stroke-width="2" />
          {/if}
          <text x="16" y="22" text-anchor="middle" font-size="17" font-weight="bold" fill="var(--parchment)" font-family="Georgia, serif">{letterOf(item, name)}</text>
        </svg>
      {:else if piece}
        <svg viewBox="0 0 {CELL} {CELL}" width="32" height="32" aria-hidden="true">
          {#if Art}
            <Art data={piece.data} size={CELL} />
          {:else}
            <PieceGlyph label={name} size={CELL} />
          {/if}
        </svg>
      {:else if stamp}
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <path d={stamp.path} fill={stamp.filled ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      {:else}
        <span class="g">{item === '.' ? '⌫' : item.startsWith('{') ? name.slice(0, 2) : item}</span>
      {/if}
    </button>
  {/each}
</div>
  <p class="legend" data-testid="swatch-legend">
    {#if selectedName !== null}<span class="legend-name">{selectedName}</span>{/if}
  </p>
  {#if tip}
    <div
      id="swatch-tip"
      class="tip"
      role="tooltip"
      data-testid="swatch-tip"
      style:bottom="calc(100% - {tip.top}px + 6px)"
      style:--caret="{tip.caret}px"
    >
      <b>{tip.name}</b>{#if tip.meaning}: {tip.meaning}{/if}
    </div>
  {/if}
</div>

<style>
  .legend-wrap {
    position: relative;
    flex: none;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .legend {
    margin: 0;
    min-height: 20px;
    font-size: 13px;
    line-height: 20px;
    color: var(--ink);
  }
  .legend-name {
    font-family: Georgia, serif;
    font-weight: bold;
  }
  .tip {
    position: absolute;
    left: 0;
    right: 0;
    z-index: 5;
    box-sizing: border-box;
    padding: 5px 8px;
    border: 1px solid var(--ink);
    border-radius: var(--radius);
    background: var(--parchment);
    box-shadow: 0 2px 6px rgba(43, 33, 24, 0.35);
    font-size: 12px;
    line-height: 1.3;
    color: var(--ink);
    pointer-events: none;
  }
  .tip::after {
    content: '';
    position: absolute;
    top: 100%;
    left: calc(var(--caret) - 6px);
    border: 6px solid transparent;
    border-top-color: var(--ink);
  }
  .swatches {
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    grid-auto-rows: 44px;
    flex: none;
    /* The cap is set from the room that is left (script): whole rows, then scroll. */
    overflow-y: auto;
    scroll-snap-type: y mandatory;
    overscroll-behavior: contain;
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }
  .plinth {
    position: absolute;
    width: 31px;
    height: 22px;
    bottom: -2px;
  }
  .figure {
    position: relative;
    height: 39px;
    max-width: 100%;
    object-fit: contain;
    bottom: 2px;
  }
  .swatch {
    scroll-snap-align: start;
    position: relative;
    overflow: hidden;
    display: grid;
    place-items: center;
    min-width: 0;
    padding: 0;
    border: 0;
    border-right: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
    background: var(--parchment-dark);
    color: var(--ink);
    cursor: pointer;
    /* A long-press names the swatch: no iOS callout or text selection over it. */
    -webkit-touch-callout: none;
    user-select: none;
  }
  .g {
    font: bold 20px Georgia, serif;
  }
  .on {
    outline: 3px solid var(--select);
    outline-offset: -3px;
    background: #f6e3b4;
  }
</style>
