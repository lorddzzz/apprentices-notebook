<script lang="ts">
  import type { Coord } from '$engine';
  import { cellCenter } from '../../components/board/geometry';

  interface Props {
    cells: readonly Coord[];
  }

  let { cells }: Props = $props();
</script>

<!--
  The house boils over (BH-12): a pale steam burst (a scalloped dashed ring and a glow, no red:
  the banner and the storm carry the danger) and three rising puffs on every cloud tile, each tile a
  beat after the last in reading order, ending where the storm lands. Own cell only.
-->
<g data-fx="boil-over">
  {#each cells as at, i (`${at.x},${at.y}`)}
    {@const c = cellCenter(at)}
    <g style:--d="{Math.min(i, 8) * 30}ms">
      <circle class="wash" cx={c.x} cy={c.y} r="40" />
      <circle class="ring" cx={c.x} cy={c.y} r="42" />
      <circle class="puff" cx={c.x - 20} cy={c.y + 10} r="16" />
      <circle class="puff two" cx={c.x + 18} cy={c.y + 4} r="20" />
      <circle class="puff three" cx={c.x} cy={c.y - 8} r="14" />
    </g>
  {/each}
</g>

<style>
  .wash {
    fill: var(--parchment);
    animation: wash 460ms ease-out var(--d) both;
  }
  .ring {
    fill: none;
    stroke: var(--ink-soft);
    stroke-width: 4;
    stroke-dasharray: 10 8;
    stroke-linecap: round;
    animation: wash 460ms ease-out var(--d) both;
  }
  .puff {
    fill: var(--m-steam);
    stroke: var(--ink-soft);
    stroke-width: 3;
    animation: rise 460ms ease-out var(--d) both;
  }
  .two {
    animation-delay: calc(var(--d) + 40ms);
  }
  .three {
    animation-delay: calc(var(--d) + 80ms);
  }
  @keyframes wash {
    0% {
      opacity: 0;
    }
    30% {
      opacity: 0.55;
    }
    100% {
      opacity: 0;
    }
  }
  @keyframes rise {
    0% {
      transform: translateY(12px);
      opacity: 0;
    }
    30% {
      opacity: 0.95;
    }
    100% {
      transform: translateY(-34px);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .wash,
    .ring,
    .puff {
      animation-duration: 120ms;
    }
  }
</style>
