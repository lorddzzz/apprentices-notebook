<script lang="ts">
  import type { UnitView } from '../../../app/view';
  import { CELL } from './geometry';

  interface Props {
    units: readonly UnitView[];
  }

  let { units }: Props = $props();

  // DR3-22: one slim row up to 8, a number beyond. Pips share a 64-unit strip under the feet, so
  // a big health pool makes them narrower instead of wrapping onto a second line.
  const ROW_MAX = 8;
  const STRIP = 64;
  const GAP = 3;
  const PIP_H = 8;

  interface Pip {
    x: number;
    y: number;
    w: number;
    h: number;
    full: boolean;
  }

  function pipsOf(hp: number, maxHp: number): Pip[] {
    const w = Math.min(11, (STRIP - GAP * (maxHp - 1)) / maxHp);
    const width = maxHp * w + (maxHp - 1) * GAP;
    return Array.from({ length: maxHp }, (_, i) => ({
      x: CELL / 2 - width / 2 + i * (w + GAP),
      y: CELL - 4 - PIP_H,
      w,
      h: PIP_H,
      full: i < hp,
    }));
  }
</script>

<!-- Under the foot, in the overlay group: a figure below never covers its row above's HP. -->
<g pointer-events="none" data-layer="hp">
  {#each units as unit (unit.id)}
    <g transform="translate({unit.pos.x * CELL} {unit.pos.y * CELL})" data-hp={unit.id}>
      {#if unit.maxHp > ROW_MAX}
        <rect x="22" y="72" width="56" height="26" rx="13" fill="var(--parchment)" stroke="var(--ink)" stroke-width="3" />
        <text
          x="50"
          y="92"
          text-anchor="middle"
          font-size="24"
          font-weight="bold"
          fill="var(--ink)"
          font-family="var(--font-serif)"
        >{unit.hp}/{unit.maxHp}</text>
      {:else}
        {#each pipsOf(unit.hp, unit.maxHp) as p, i (i)}
          <rect
            x={p.x}
            y={p.y}
            width={p.w}
            height={p.h}
            rx="1.5"
            fill={p.full ? 'var(--ink)' : 'var(--parchment)'}
            stroke="var(--ink)"
            stroke-width="1.5"
            paint-order="stroke"
          />
        {/each}
      {/if}
    </g>
  {/each}
</g>
