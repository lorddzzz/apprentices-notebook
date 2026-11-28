<script lang="ts">
  import type { BoardView } from '../../../app/view';
  import { cellOrigin } from '../../components/board/geometry';
  import type { BoardLayerSlot } from '..';
  import { hasBridges } from './board';
  import BridgeSignals from './BridgeSignals.svelte';

  interface Props {
    view: BoardView;
    /** `under` (the fog: a surface piece) goes beneath the figures; `signals` and `badges` are tactical and drawn by `BridgeSignals`. */
    layer: BoardLayerSlot;
  }

  let { view, layer }: Props = $props();

  const bridged = $derived(hasBridges(view));
  const fog = $derived(
    view.tiles.flatMap((t, i) =>
      t.drop ? [{ x: i % view.width, y: Math.floor(i / view.width) }] : [],
    ),
  );
</script>

<!--
  The bridges' decorative board mark (BR-14, UD-8): the fog over every fallen tile, under the figures.
  Its tactical siblings (fracture perimeter, chalk, carry arrow, fall badge) live in BridgeSignals,
  which this layer hands the other slots to.
-->
{#if bridged}
  {#if layer === 'under'}
    <g pointer-events="none" data-layer="bridges-under">
      {#each fog as at (`${at.x},${at.y}`)}
        {@const o = cellOrigin(at)}
        <g data-fog="{at.x},{at.y}">
          <rect x={o.x} y={o.y} width="100" height="100" fill="var(--parchment)" opacity="0.95" /><rect x={o.x} y={o.y} width="100" height="100" fill="var(--m-steam)" opacity="0.5" />
          <g class="mist" fill="none" stroke="var(--parchment)" stroke-width="6" stroke-linecap="round" opacity="0.95">
            <path d="M{o.x + 8} {o.y + 32}q14-12 28 0t28 0 28 0" />
            <path d="M{o.x + 4} {o.y + 62}q14-12 28 0t28 0 28 0" />
            <path d="M{o.x + 14} {o.y + 86}q12-9 24 0t24 0" />
          </g>
        </g>
      {/each}
    </g>
  {:else}
    <BridgeSignals {view} {layer} />
  {/if}
{/if}

<style>
  .mist {
    animation: mist 5s ease-in-out infinite alternate;
  }
  @keyframes mist {
    to {
      transform: translateX(6px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .mist {
      animation: none;
    }
  }
</style>
