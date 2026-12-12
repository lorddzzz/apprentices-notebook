<script lang="ts">
  import type { Snippet } from 'svelte';
  import { MAP_CAPTION_WIDTH, MAP_SELECTED_WIDTH, type MapNode, nodeTag } from '../../../app/city';
  import { href } from '../../../app/routes';
  import { DISTRICT_UI } from '../../districts';

  interface Props {
    node: MapNode;
    onopen: () => void;
    /** Opens the district's own map sheet (the Seam's margin), when its UI module has one. */
    onsheet?: () => void;
    /** Drawn below the caption: the Seam's slot for the lower Seam and the owner's door. */
    under?: Snippet;
    /** The district's ink is drawn on the plate: the art is its mark, so no dot sits on it. */
    inked?: boolean;
    /** The district the player last picked: its name is lettered large, with one line under it. */
    selected?: boolean;
    /** Another district on this tier is selected: the small name lifts clear of its wider lettering. */
    lifted?: boolean;
  }

  let { node, onopen, onsheet, under, inked = false, selected = false, lifted = false }: Props = $props();
  const open = $derived(node.state === 'open');
  /** The district's own solved art (its UI module), if it has one. */
  const sheetLabel = $derived(DISTRICT_UI[node.id]?.mapSheet?.label);
  const lockLabel = $derived(DISTRICT_UI[node.id]?.thresholdLabel ?? 'Try the lock');
  const Art = $derived(node.solved ? DISTRICT_UI[node.id]?.solvedArt?.[node.solvedArt] : undefined);
</script>

{#snippet markArt()}
  <svg class="mark" viewBox="0 0 24 24" aria-hidden="true">
    {#if Art}
      <Art />
    {:else if node.solved}
      <!-- a district with no art of its own yet: a ringed dot with a tick through it -->
      <circle cx="12" cy="12" r="8" class="char" />
      <path d="M8 12l3 3 5-6" class="char" />
    {:else}
      <circle cx="12" cy="12" r="6" class="dot" />
    {/if}
  </svg>
{/snippet}

<!-- The node is a zero-size anchor at the district's spot; the mark and the lettering hang off it. -->
<div
  class="node {node.label}"
  class:open
  class:heard={!open}
  class:fresh={node.fresh}
  class:inked={inked && open}
  class:selected
  class:lifted
  style:--x={node.x}
  style:--y={node.y}
  style:--w="{selected ? MAP_SELECTED_WIDTH : MAP_CAPTION_WIDTH}px"
  data-testid={`node-${node.id}`}
  data-state={node.state}
  data-label={node.label}
  data-lean={node.lean}
  data-selected={selected}
>
  {#if open}
    <!-- DR3-16: the district's mark opens it as its name does; the name stays the button a reader finds. -->
    <button type="button" class="mark-hit" tabindex="-1" aria-hidden="true" onclick={onopen}>
      {@render markArt()}
    </button>
  {:else}
    <span class="mark-hit">{@render markArt()}</span>
  {/if}
  <div class="caption">
    {#if open}
      <button type="button" class="name" onclick={onopen} data-testid={`open-${node.id}`}>
        {node.name}{#if node.heart}<span class="heart" role="img" aria-label="heart cleared"> ✦</span>{/if}
      </button>
    {:else}
      <h2 class="name smudge">{node.name}</h2>
    {/if}
    {#if selected}<p class="tag" data-testid={`tag-${node.id}`}>{nodeTag(node)}</p>{/if}
    {#if node.checkpoint}
      <p class="doorway" data-testid={`checkpoint-${node.id}`}>
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 11V5a4 4 0 0 1 8 0v6M2 11h8" /></svg>
        {node.checkpoint}
      </p>
    {/if}
    {#if sheetLabel && onsheet}
      <button type="button" class="margin-link" onclick={onsheet} data-testid={`sheet-${node.id}`}>{sheetLabel}</button>
    {/if}
    {#if !open}
      <p class="line">&ldquo;{node.line}&rdquo;</p>
      <p class="barred">{node.barred}</p>
      {#if node.tryLock}
        <a class="lock" href={href('threshold', { d: node.id })} data-testid={`try-lock-${node.id}`}>
          {lockLabel}
        </a>
      {/if}
    {/if}
    {#if under}<div class="under">{@render under()}</div>{/if}
  </div>
</div>

<style>
  /*
   * Ink lettering straight on the painted map (T15a, probe variant A): warm near-black type with a
   * flat cream halo that follows the glyphs. No box, no wash. The layer is a size container, so
   * `cqw` is 1% of the page's real width and the lettering can be kept on the page without
   * moving its mark.
   */
  .node {
    --halo: #f1e6cc;
    --lettering: #2b2118;
    position: absolute;
    left: calc(var(--x) * 1%);
    top: calc(var(--y) * 1%);
    width: 0;
    height: 0;
    color: var(--lettering);
    font-family: var(--font-serif);
  }
  .mark-hit {
    position: absolute;
    left: -14px;
    top: -14px;
    flex: none;
    display: block;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  span.mark-hit {
    cursor: default;
    pointer-events: none;
  }
  .mark {
    display: block;
    width: 28px;
    height: 28px;
    overflow: visible;
  }
  .dot {
    fill: var(--ink);
    stroke: var(--ink);
    stroke-width: 1.5;
  }
  /* The lettering: its box is only a frame for the glyphs, wider than the mark and clamped to the
     page (`--w` wide; the clamp keeps both edges on the page, whatever x the district sits at). */
  .caption {
    --half: min(var(--w) / 2, 50cqw);
    position: absolute;
    left: calc(clamp(0px, var(--x) * 1cqw - var(--half), 100cqw - 2 * var(--half)) - var(--x) * 1cqw);
    width: calc(2 * var(--half));
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    pointer-events: none;
    /* A flat ring hugging the glyphs, then layered blur to soften its edge into the paper. */
    -webkit-text-stroke: 4px var(--halo);
    paint-order: stroke fill;
    text-shadow:
      0 0 1px var(--halo),
      0 0 2px var(--halo),
      0 0 3px var(--halo),
      0 0 5px var(--halo),
      0 0 8px var(--halo),
      0 0 11px var(--halo);
  }
  .caption > :global(*) {
    pointer-events: auto;
  }
  .below .caption {
    top: 14px;
  }
  .above .caption {
    bottom: 14px;
    justify-content: flex-end;
  }
  /* The ink art is drawn about the anchor: the lettering steps clear of it. */
  .inked.below .caption {
    top: 34px;
  }
  .inked.above .caption {
    bottom: 34px;
  }
  .lifted.above .caption {
    bottom: 100px;
  }
  .left .caption,
  .right .caption {
    top: -14px;
    width: var(--w);
  }
  .left .caption {
    left: auto;
    right: 14px;
    align-items: flex-end;
    text-align: right;
  }
  .right .caption {
    left: 14px;
    align-items: flex-start;
    text-align: left;
  }
  .inked .dot {
    visibility: hidden;
  }
  .heard .dot {
    fill: var(--ink-faint);
    stroke: var(--ink-faint);
    stroke-dasharray: 3 3;
    filter: blur(1px);
  }
  .char {
    fill: none;
    stroke: var(--ink);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .name {
    position: relative;
    margin: 0;
    padding: 0 var(--space-1);
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    line-height: 20px;
    color: inherit;
    background: none;
    border: 0;
    min-height: var(--tap);
    cursor: pointer;
    text-wrap: balance;
  }
  .selected .name {
    min-height: 0;
    padding: 0 var(--space-1) 6px;
    font-size: 34px;
    line-height: 38px;
  }
  /* The one pen stroke: short, tapered, only under the selected name. */
  .selected .name::after {
    content: '';
    position: absolute;
    left: calc(50% - 44px);
    bottom: 0;
    width: 88px;
    height: 6px;
    background: #614332;
    clip-path: path('M 0 4 Q 26 -1 70 1.5 L 88 3 Q 32 2 3 6 Z');
    pointer-events: none;
  }
  .smudge {
    min-height: 0;
    font-style: italic;
    color: var(--ink-soft);
    cursor: default;
  }
  .tag {
    margin: 0;
    font-size: 15px;
    line-height: 20px;
    font-weight: 400;
    text-wrap: balance;
  }
  .margin-link {
    margin: 0;
    padding: 0 var(--space-1);
    min-height: var(--tap);
    font: inherit;
    font-style: italic;
    font-size: 17px;
    color: var(--ink-soft);
    background: none;
    border: 0;
    border-bottom: 1px dashed var(--ink-faint);
    cursor: pointer;
  }
  .doorway {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    margin: var(--space-1) 0 0;
    font-size: 14px;
    font-style: italic;
    color: var(--accent);
  }
  .doorway svg {
    flex: none;
    width: 12px;
    height: 12px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
  }
  .line {
    margin: var(--space-1) 0 0;
    font-style: italic;
    font-size: 17px;
    color: var(--ink-soft);
  }
  .barred {
    margin: var(--space-1) 0 0;
    font-size: 15px;
    font-style: italic;
    color: var(--ink-soft);
  }
  .lock {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-top: var(--space-2);
    padding: 0 var(--space-2);
    min-height: var(--tap);
    white-space: nowrap;
    border: 2px solid var(--accent);
    border-radius: var(--radius);
    background: var(--halo);
    color: var(--accent);
    font-weight: bold;
    text-decoration: none;
    text-shadow: none;
  }
  .heart {
    color: var(--accent);
  }
  .fresh .name {
    color: var(--m-ink);
  }
  .fresh .mark,
  .fresh .caption {
    animation: fresh-ink var(--dur-base) ease-out;
  }
  @keyframes fresh-ink {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fresh .mark,
    .fresh .caption {
      animation: none;
    }
  }
</style>
