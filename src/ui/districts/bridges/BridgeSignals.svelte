<script lang="ts">
  import { ENEMIES } from '$data';
  import type { BoardView } from '../../../app/view';
  import { cellCenter, cellOrigin } from '../../components/board/geometry';
  import type { BoardLayerSlot } from '..';
  import { bridgeArtOf, crackedTiles } from './board';
  import { carryArrow, chalkOf, perimeter } from './view';

  interface Props {
    view: BoardView;
    /** `signals` (above every figure) or `badges` (the standing-on-a-crack marks); `under` draws nothing here. */
    layer: BoardLayerSlot;
  }

  let { view, layer }: Props = $props();

  const cracked = $derived(crackedTiles(view));
  /** Apprentices and foes that will fall with their tile (a flier never does). */
  const standing = $derived(
    view.units.filter((u) => {
      if (!u.alive) return false;
      if (u.kind === 'enemy' && ENEMIES[u.def as keyof typeof ENEMIES].flies) return false;
      return cracked.some((c) => c.x === u.pos.x && c.y === u.pos.y);
    }),
  );
  /** Cells that carry load to a pier: a pier, a live keystone, or a span that is not cut off. */
  const held = $derived(
    new Set(
      view.tiles.flatMap((t, i) => {
        const id = t.piece?.id;
        if (!id?.startsWith('bridges:')) return [];
        if (id === 'bridges:pier') return [i];
        const a = bridgeArtOf(t.piece?.data);
        return a.stone > 0 && !a.cracked ? [i] : [];
      }),
    ),
  );
  /** The load path: a short bar across each edge between two held neighbours, never over a cell's centre. */
  const links = $derived(
    [...held].flatMap((i) => {
      const x = i % view.width;
      const y = Math.floor(i / view.width);
      const out: { key: string; x: number; y: number; vertical: boolean }[] = [];
      const o = cellOrigin({ x, y });
      if (x + 1 < view.width && held.has(i + 1))
        out.push({ key: `${i}h`, x: o.x + 100, y: o.y + 50, vertical: false });
      if (held.has(i + view.width))
        out.push({ key: `${i}v`, x: o.x + 50, y: o.y + 100, vertical: true });
      return out;
    }),
  );
  const telegraphs = $derived(chalkOf(view.units));
  const carries = $derived(telegraphs.filter((t) => t.kind === 'carry'));
  const circles = $derived(telegraphs.filter((t) => t.kind === 'chalk'));
</script>

<!--
  The bridges' TACTICAL signals (UD-8), split out of the decorative layer: they carry rules facts, so
  they use the shared overlay vocabulary and never a district hue. A dashed outline round each cracked
  section (the section that will fall at dusk: this is the load path's complement, what is cut off from
  every pier), the load path (solid bars across the edges between held stones, so the way to a pier reads across the fog), the Warden's chalk circle on its victim, the Gargoyle's carry arrow, and a badge on each
  unit standing on a crack (a ringed disc with a falling chevron: a parchment face, so it stays
  legible over a cracked slab, and the overlay colour only in ring and glyph).
-->
<g pointer-events="none" data-layer="bridges-{layer}">
  {#if layer === 'signals'}
    {#each links as l (l.key)}
      <g data-load-path={l.key} transform="translate({l.x} {l.y}){l.vertical ? ' rotate(90)' : ''}">
        <path d="M-17 0H17" fill="none" stroke="var(--parchment)" stroke-width="12" stroke-linecap="round" />
        <path d="M-17 0H17" fill="none" stroke="var(--overlay-shield)" stroke-width="6" stroke-linecap="round" />
      </g>
    {/each}
    {#if cracked.length > 0}
      <path d={perimeter(cracked)} fill="none" stroke="var(--parchment)" stroke-width="11" stroke-linecap="round" opacity="0.9" />
      <path d={perimeter(cracked)} fill="none" stroke="var(--overlay-danger)" stroke-width="6" stroke-dasharray="14 9" stroke-linecap="round" data-outline="cracked" />
    {/if}

    {#each circles as c (c.id)}
      {@const m = cellCenter(c.to)}
      <g data-chalk={c.id}>
        <ellipse cx={m.x} cy={m.y + 4} rx="42" ry="39" fill="none" stroke="var(--ink)" stroke-width="9" opacity="0.5" />
        <ellipse cx={m.x} cy={m.y + 4} rx="42" ry="39" fill="none" stroke="var(--parchment)" stroke-width="5" stroke-dasharray="26 5 9 5" stroke-linecap="round" />
        <path d="M{m.x - 26} {m.y + 38}q26 8 52 0" fill="none" stroke="var(--parchment)" stroke-width="3" stroke-linecap="round" opacity="0.8" />
      </g>
    {/each}

    {#each carries as c (c.id)}
      {@const a = carryArrow(c.from, c.to)}
      <g data-carry={c.id}>
        <path d={a.line} fill="none" stroke="var(--parchment)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" />
        <path d={a.line} fill="none" stroke="var(--overlay-danger)" stroke-width="8" stroke-linecap="round" stroke-dasharray="3 14" />
        <path d={a.head} fill="none" stroke="var(--parchment)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" />
        <path d={a.head} fill="none" stroke="var(--overlay-danger)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
      </g>
    {/each}
  {:else if layer === 'badges'}
    {#each standing as u (u.id)}
      {@const o = cellOrigin(u.pos)}
      <g data-fall-badge={u.id} transform="translate({o.x + 83} {o.y + 17})">
        <circle r="15" fill="var(--parchment)" stroke="var(--overlay-danger)" stroke-width="4.5" />
        <path d="M-8 -5L0 4L8 -5M-8 3L0 12L8 3" fill="none" stroke="var(--overlay-danger)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" transform="scale(0.75) translate(0 -3)" />
      </g>
    {/each}
  {/if}
</g>
