<script lang="ts">
  import { untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { key } from '$engine';
  import type { StepMarker } from '../../../app/playback.svelte';
  import { motionScale, type PlaybackSpeed } from '../../../app/timing';
  import { trailOf } from '../../../app/trail';
  import { cellCenter, cellOrigin, pointsAttr } from './geometry';
  import { TONE_COLOR } from './tones';

  interface Props {
    /** Shown steps so far, in log order. Empty at rest. */
    markers: readonly StepMarker[];
    speed?: PlaybackSpeed;
  }

  let { markers, speed = 1 }: Props = $props();

  const R = 26;
  const FADE_MS = 300;
  const k = $derived(motionScale() / speed);

  const trail = $derived.by(() => {
    const latest = markers.at(-1);
    const current = latest?.current === null ? latest.n + 1 : (latest?.current ?? latest?.n ?? 0);
    return trailOf(
      markers.map((m) => ({ from: m.at, order: m.n, first: m.first })),
      current,
    );
  });

  let remembered = $state.raw<typeof trail | null>(null);
  $effect(() => {
    if (markers.length > 0) {
      remembered = trail;
    } else if (untrack(() => remembered !== null)) {
      const timer = setTimeout(() => {
        remembered = null;
      }, FADE_MS * untrack(() => k));
      return () => clearTimeout(timer);
    }
  });

  const markersShown = $derived(markers.length > 0 ? trail : remembered);
  const fading = $derived.by(() => {
    if (!markersShown) return [];
    const { live, fading } = markersShown;
    const byCell = new Map(fading.map((step, i) => [key(step.from), { step, age: fading.length - i }]));
    if (live) byCell.delete(key(live.from));
    return [...byCell.values()];
  });
</script>

<g
  class:reduced={prefersReducedMotion.current}
  pointer-events="none"
  data-layer="step-markers"
  style:--k={k}
  style:--trail-ink={TONE_COLOR.ink}
  style:--fade-ms="{FADE_MS}ms"
>
  {#each trail.segments as segment, i (i)}
    {@const points = pointsAttr([cellCenter(segment.from), cellCenter(segment.to)])}
    {@const width = 2.5 + 3.5 / (1 + segment.age / 4)}
    <g class="segment" opacity={0.3 + 0.7 / (1 + segment.age / 5)} data-trail-age={segment.age}>
      <polyline {points} pathLength="1" class="understroke" stroke-width={width + 2} />
      <polyline {points} pathLength="1" class="ink" stroke-width={width} />
    </g>
  {/each}
  <g class:ending={markers.length === 0 && remembered !== null}>
    {#each fading as { step, age } (step.order)}
      {@const c = cellCenter(step.from)}
      <circle class="trace" cx={c.x} cy={c.y} r={10 - age} opacity={0.78 - age * 0.16} />
    {/each}
    {#if markersShown?.live}
      {@const m = markersShown.live}
      {@const o = cellOrigin(m.from)}
      {#key m.order}
        <g class="marker" class:gold={m.first} data-marker={m.order} transform="translate({o.x + R} {o.y + R + 4})">
          <circle class="disc" r={R} />
          <text class="num" y="12" text-anchor="middle">{m.order}</text>
        </g>
      {/key}
    {/if}
  </g>
</g>

<style>
  .segment {
    transition: opacity calc(160ms * var(--k)) ease-out;
  }
  .segment polyline {
    fill: none;
    stroke-linecap: round;
    stroke-dasharray: 1;
    animation: draw calc(160ms * var(--k)) ease-out both;
    transition: stroke-width calc(160ms * var(--k)) ease-out;
  }
  .understroke {
    stroke: #18131d;
    stroke-opacity: 0.7;
  }
  .ink {
    stroke: var(--trail-ink);
    stroke-opacity: 0.6;
  }
  .trace {
    fill: var(--ink);
    stroke: var(--parchment);
    stroke-width: 2;
    transition: opacity calc(160ms * var(--k)) ease-out;
  }
  .marker {
    animation: drop calc(160ms * var(--k)) ease-out both;
  }
  .disc {
    fill: var(--ink);
    stroke: var(--parchment);
    stroke-width: 4;
  }
  .num {
    font: bold 32px var(--mono);
    fill: var(--parchment);
  }
  .gold .disc {
    fill: var(--gold);
    stroke: var(--ink);
  }
  .gold .num {
    fill: var(--ink);
  }
  .ending {
    animation: out calc(var(--fade-ms) * var(--k)) ease-in both;
  }
  .reduced .segment polyline {
    animation: none;
    stroke-dasharray: none;
  }
  .reduced .marker {
    animation-name: appear;
  }
  @keyframes draw {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes drop {
    from {
      opacity: 0;
      translate: 0 -18px;
    }
    to {
      opacity: 1;
      translate: 0 0;
    }
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes out {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
</style>
