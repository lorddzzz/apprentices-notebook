<script lang="ts">
  import { type Snippet, untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { PAPER } from '$data/tuning';
  import { type Coord, key, latticeLabel } from '$engine';
  import { type CellBounds, pageBounds } from '$engine/page';
  import { cellTabStop, editAt, framePage, rememberView, renderedCells, resizeView, sessionView, type ViewSize, type ViewTransform, visibleWindow, worldToScreen } from '../../../app/latticeViewport';
  import { latticePan } from '../../attach/latticePan';
  import { latticeGestures } from './latticeGestures';
  import { openingView, sameView } from './openingView';
  import { alignView, fadeMask } from './viewportSnap';

  interface Props {
    sessionKey: string;
    readonly?: boolean;
    occupied: readonly Coord[];
    onCellTap: (at: Coord) => void;
    onCellHold: (at: Coord) => void;
    cell: Snippet<[Coord]>;
    overlay?: Snippet<[CellBounds, number]>;
    /** A page that has no remembered view opens at Fit (the pocket notebook shows the whole chain). */
    fitOnLoad?: boolean;
    cellLabel?: (at: Coord) => string;
    /** The controls sit in a slim toolbar row on the page (the notebook) instead of the Lab's roomier one. */
    floating?: boolean;
    controls?: Snippet;
    /** Joins the toolbar row at its left (the Study's ink pot), so nothing floats over the grid. */
    lead?: Snippet;
  }
  let { sessionKey, readonly = false, occupied, onCellTap, onCellHold, cell, overlay, cellLabel = latticeLabel, floating = false, controls, lead, fitOnLoad = false }: Props = $props();
  let surface = $state<HTMLDivElement>();
  let width = $state(0);
  let height = $state(0);
  let loadedKey = $state<string | null>(null);
  let view = $state<ViewTransform>(framePage([], { width: 300, height: 300 }));
  const size = $derived({ width, height });
  const cells = $derived(renderedCells(view, size, occupied));
  const bounds = $derived(view.mode === 'fit' ? pageBounds(occupied) : visibleWindow(view, size));
  const origin = $derived(worldToScreen(view, bounds.origin));
  // DR3-5/6, UF-2: the grid runs to the panel's edges and fades out there over one band, the same on
  // all four sides and in every view (no hard cut through a socket, no strip of bare paper), and a drag leaves the paper where it was let go: no snap after a move.
  // Views the page sets itself (opening, Fit, Edit scale) still start on whole cells.
  function show(next: ViewTransform, to: ViewSize = size): void { view = next; rememberView(sessionKey, next, to); }
  function update(next: ViewTransform): void { show(alignView(next, size)); }
  // A remembered view comes back as it was; a page with none opens on its chain (see `openingView`).
  function openingFor(key: string): ViewTransform {
    const saved = sessionView(key, occupied, size);
    return sameView(saved, framePage(occupied, size)) ? openingView(occupied, size) : saved;
  }
  $effect(() => {
    if (width > 0 && height > 0 && loadedKey !== sessionKey) {
      view = untrack(() => alignView(fitOnLoad ? framePage(occupied, size, true) : openingFor(sessionKey), size));
      loadedKey = sessionKey;
    }
  });
  const measure: Attachment<HTMLElement> = el => {
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const previous = { width, height };
      width = entry.contentRect.width; height = entry.contentRect.height;
      if (previous.width > 0 && previous.height > 0 && loadedKey === sessionKey) {
        const to = { width, height };
        show(alignView(view.mode === 'fit' ? framePage(occupied, to, true) : resizeView(view, previous, to), to), to);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  };
  function point(client: Coord): Coord {
    if (!surface) return client;
    const rect = surface.getBoundingClientRect();
    return { x: client.x - rect.left, y: client.y - rect.top };
  }
  const { activate, options: panOptions } = latticeGestures({
    readonly: () => readonly,
    view: () => view,
    size: () => size,
    update,
    pan: next => show(next),
    point,
    hit: client => {
      const hit = surface?.ownerDocument.elementFromPoint(client.x, client.y)?.closest<HTMLElement>('[data-at]');
      return hit && surface?.contains(hit) && hit.dataset.at ? hit.dataset.at : null;
    },
    onCellTap: at => onCellTap(at),
    onCellHold: at => onCellHold(at),
  });
  const gestures = latticePan(panOptions);
  const mask = fadeMask();
</script>

<div class="paper-viewport" class:floating data-testid="lattice-viewport" data-mode={view.mode}>
  <div class="paper-controls" class:floating data-testid="lattice-toolbar">
    {#if lead}<div class="paper-lead">{@render lead()}</div>{/if}
    {@render controls?.()}
    <!-- DR3-4: on the page (floating) the two are small drawn marks, so they take less of the board -->
    <button type="button" class:mark={floating} aria-label="Fit" title="Fit the whole page" data-testid="lattice-fit" onclick={() => update(framePage(occupied, size, true))}>
      {#if floating}
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
        </svg>
      {:else}Fit{/if}
    </button>
    <button type="button" class:mark={floating} aria-label={readonly ? 'Read scale' : 'Edit scale'} title={readonly ? 'Read scale' : 'Edit scale'} data-testid="lattice-scale" onclick={() => update(editAt(view, { x: width / 2, y: height / 2 }, size))}>
      {#if floating}
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="M15 15l5 5M8 10.5h5M10.5 8v5" />
        </svg>
      {:else}{readonly ? 'Read scale' : 'Edit scale'}{/if}
    </button>
    {#if view.mode === 'fit' && !floating}<span>Tap a region to {readonly ? 'read' : 'edit'}</span>{/if}
  </div>
  {#key sessionKey}
  <div class="paper-surface" bind:this={surface} {@attach measure} {@attach gestures}>
    <div class="paper-window" style:mask-image={mask} style:-webkit-mask-image={mask}>
    {#each cells as at (key(at))}
      {@const p = worldToScreen(view, at)}
      {@const marker = view.mode === 'fit' && view.pitch < PAPER.fitMarkerSize}
      <button type="button" class="paper-cell" class:overview-marker={marker} data-at={key(at)} aria-label={cellLabel(at)} tabindex={cellTabStop(view, at, size) ? 0 : -1}
        style:left={`${p.x + (marker ? (view.pitch - PAPER.fitMarkerSize) / 2 : 0)}px`} style:top={`${p.y + (marker ? (view.pitch - PAPER.fitMarkerSize) / 2 : 0)}px`} style:width={`${marker ? PAPER.fitMarkerSize : view.pitch}px`} style:height={`${marker ? PAPER.fitMarkerSize : view.pitch}px`}
        onclick={e => { if (e.detail === 0) activate(at); }}>
        <span class="paper-content" style:transform={`scale(${view.pitch / PAPER.editPitch})`}>
          {@render cell(at)}
        </span>
      </button>
    {/each}
    {#if overlay}
      <div class="paper-overlay" style:left={`${origin.x}px`} style:top={`${origin.y}px`}
        style:width={`${bounds.width * view.pitch}px`} style:height={`${bounds.height * view.pitch}px`}>
        {@render overlay(bounds, view.pitch)}
      </div>
    {/if}
    </div>
  </div>
  {/key}
</div>

<style>
  .paper-viewport { width: 100%; min-width: 0; min-height: 0; height: var(--lattice-viewport-height, auto); display: flex; flex-direction: column; }
  .paper-controls { flex: none; display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; padding-block: 0.4rem; padding-right: var(--lattice-controls-reserve, 0px); box-sizing: border-box; }
  .paper-controls button { min-width: var(--tap, 44px); min-height: 44px; padding: 0 var(--space-3, 12px); border: 2px solid var(--line); border-radius: var(--radius); background: var(--parchment); color: var(--ink); font-size: 16px; cursor: pointer; }
  .paper-controls button:active { transform: translateY(1px); filter: brightness(1.15); }
  .paper-controls button:focus-visible { outline: 3px solid var(--select); outline-offset: 2px; }
  .paper-viewport { position: relative; }
  /* DR2-E1/E2, UF-2: one row over the top of the grid (the grid runs under it, so no strip above it).
     The pot leads on the left, the buttons follow on the right and never overlap (a very narrow page
     wraps the pot onto its own line instead). Only the buttons and the pot catch touches. */
  .paper-controls.floating { position: absolute; inset: 0 0 auto; z-index: 2; gap: 2px 6px; padding: 4px 6px 2px; justify-content: flex-end; pointer-events: none; }
  .paper-controls.floating > :global(*) { pointer-events: auto; }
  .paper-controls.floating > .paper-lead { pointer-events: none; }
  .paper-lead :global(button) { pointer-events: auto; }
  .paper-lead { display: flex; flex: none; align-items: center; margin-right: auto; }
  .paper-controls.floating :global(button) { flex: none; min-height: var(--tap, 44px); padding: 0 var(--space-2, 8px); border-width: 1.5px; border-color: var(--home-ink-soft, #5a4a3a); font: 600 15px var(--font-serif); white-space: nowrap; background: rgba(241, 230, 204, 0.94); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3); }
  /* DR3-4: the drawn marks are squarer and quieter than a worded button; the target stays 44 px. */
  .paper-controls.floating .mark { display: inline-flex; align-items: center; justify-content: center; min-width: var(--tap, 44px); min-height: var(--tap, 44px); width: var(--tap, 44px); padding: 0; border-radius: 50%; color: var(--home-ink, #2b2118); background: rgba(241, 230, 204, 0.8); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25); }
  .paper-viewport.floating .paper-surface { background: transparent; }
  .paper-controls span { font-size: 0.8rem; }
  .paper-surface { position: relative; width: 100%; height: var(--lattice-surface-height, min(52vh, 420px)); min-height: var(--lattice-surface-min-height, 240px); flex: var(--lattice-surface-flex, none); overflow: clip; touch-action: none; user-select: none; background: var(--paper, #f3ead6); }
  .paper-window { position: absolute; inset: 0; }
  /* The paper continues past the panel: cells cut by an edge fade into it instead of ending in a line.
     The gradients come from `fadeMask` (inline); the two axes are intersected here. */
  .paper-window {
    -webkit-mask-composite: source-in;
    mask-composite: intersect;
  }
  .paper-cell { position: absolute; padding: 0; border: 0; border-radius: 0; background: transparent; color: inherit; overflow: hidden; }
  .overview-marker { background: currentColor; border-radius: 50%; }

  .paper-cell:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; z-index: 2; }
  .paper-content { display: block; width: 60px; height: 60px; transform-origin: top left; pointer-events: none; }
  .overview-marker .paper-content { visibility: hidden; }
  .paper-overlay { position: absolute; pointer-events: none; }
</style>


