<script lang="ts">
  import type { BoardView } from '../../../app/view';
  import { DROP } from './art';
  import { cellOrigin } from './geometry';
  import { bodyRect, type CloudEdges, cloudCells, SCALLOP_TOP, SIDE_ROTATE } from './steamEdges';

  const SIDES: (keyof CloudEdges)[] = ['n', 'e', 's', 'w'];
  interface Props {
    view: BoardView;
  }

  let { view }: Props = $props();

  // Clouds stand over the units: plain, branded with ink, greased, or banked thick. Scallops mark
  // only the sides that border a non-cloud cell, so joined cells read as one shape (tactical signal).
  const clouds = $derived(
    cloudCells(view.tiles, view.width).map((c) => ({
      ...c,
      rounds: view.tiles[c.at.y * view.width + c.at.x]?.rounds ?? 0,
      body: bodyRect(c.open),
      sides: SIDES.filter((k) => c.open[k]),
    })),
  );

  // A cloud over a figure thins so the figure, its side rim and its face stay readable (FT-D10 gate).
  const standing = $derived(new Set(view.units.filter((u) => u.alive).map((u) => `${u.pos.x},${u.pos.y}`)));
  const thin = (at: { x: number; y: number }, full: number): number =>
    standing.has(`${at.x},${at.y}`) ? full * 0.6 : full;
</script>

{#snippet shape(c: (typeof clouds)[number], fillOnly: boolean)}
  <!-- Body flush on joined sides; scalloped sides carry the outline (the stroke stays open) -->
  <rect x={c.body.x} y={c.body.y} width={c.body.w} height={c.body.h} stroke="none" />
  {#each c.sides as k (k)}
    <path
      d={SCALLOP_TOP}
      transform="rotate({SIDE_ROTATE[k]} 50 50)"
      data-edge={fillOnly ? undefined : k}
      stroke={fillOnly ? 'none' : undefined}
    />
  {/each}
{/snippet}

<g pointer-events="none">
  {#each clouds as c (`${c.at.x},${c.at.y}`)}
    {@const o = cellOrigin(c.at)}
    <g transform="translate({o.x} {o.y})" data-state={c.id}>
      {#if c.id === 'bank'}
        <!-- Bank: a thick bank of cloud with a bolt in its belly -->
        <g fill="var(--m-steam)" opacity={thin(c.at, 0.85)} stroke="var(--ink-soft)" stroke-opacity="0.6" stroke-width="3">
          {@render shape(c, false)}
        </g>
        <path d="M54 30 38 56h12l-6 20 20-28H52z" fill="var(--m-spark)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" />
      {:else}
        <g fill="var(--m-steam)" opacity={thin(c.at, 0.62)} stroke="#fff" stroke-opacity="0.55" stroke-width="2">
          {@render shape(c, false)}
        </g>
        {#if c.id === 'brandCloud'}
          <!-- Brand cloud: the same body stained with ink, drops hanging in it -->
          <g fill="var(--m-ink)" opacity="0.38">
            {@render shape(c, true)}
          </g>
          <g fill="var(--m-ink)" stroke="var(--parchment)" stroke-width="2.5">
            <path d={DROP} transform="translate(32 66) scale(0.8)" />
            <path d={DROP} transform="translate(60 70) scale(0.8)" />
            <path d={DROP} transform="translate(47 48) scale(0.8)" />
          </g>
        {:else if c.id === 'greaseFog'}
          <!-- Grease fog: the same body gone amber, slick strokes sliding through -->
          <g fill="var(--m-oil)" opacity="0.4">
            {@render shape(c, true)}
          </g>
          <g stroke="var(--m-oil)" stroke-width="4" stroke-linecap="round" opacity="0.85">
            <path d="M24 70 44 50" />
            <path d="M42 78 70 50" />
            <path d="M58 46 72 32" />
          </g>
        {/if}
      {/if}
      {#if c.rounds > 0}
        <text x="93" y="95" text-anchor="end" font-size="24" font-weight="bold" fill="var(--ink)" stroke="var(--parchment)" stroke-width="4" paint-order="stroke" font-family="var(--mono)">{c.rounds}</text>
      {/if}
    </g>
  {/each}
</g>
