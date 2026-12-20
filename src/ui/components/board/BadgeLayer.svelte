<script lang="ts">
  import { ENEMIES, MEMBERS } from '$data';
  import type { Coord } from '$engine';
  import type { Badge, Ghost } from '../../../app/overlay';
  import { ghostArtFor } from '../../districts';
  import MemberBadge from '../common/MemberBadge.svelte';
  import { cellCenter, cellOrigin } from './geometry';

  const taken = (at: Coord): boolean => occupied.some((o) => o.x === at.x && o.y === at.y);

  interface Props {
    badges: Badge[];
    ghosts: Ghost[];
    /** Tiles a unit stands on now: a ghost landing there (a swap) must not hide that unit's token. */
    occupied?: Coord[];
  }

  let { badges, ghosts, occupied = [] }: Props = $props();

  const FILL = { damage: 'var(--overlay-danger)', kill: 'var(--ink)', shield: 'var(--overlay-shield)' } as const;
  const tokenOf = (g: Ghost): string =>
    g.kind === 'member'
      ? MEMBERS[g.def as keyof typeof MEMBERS].token
      : ENEMIES[g.def as keyof typeof ENEMIES].token;
  /** UF-4c: a member's ghost shows their badge; a foe's keeps the token letter. */
  const memberOf = (g: Ghost) => (g.kind === 'member' ? MEMBERS[g.def as keyof typeof MEMBERS] : null);
</script>

<g pointer-events="none">
  {#each ghosts as g (g.unit)}
    {@const c = cellCenter(g.at)}
    {@const Ghost = ghostArtFor(g.def)}
    {#if Ghost}
      <!-- A foe with ghost art of its own (the crate's next tile, CN-10): drawn in its cell, not as a letter. -->
      <g data-state="ghost-crate" transform="translate({cellOrigin(g.at).x} {cellOrigin(g.at).y})">
        <Ghost />
      </g>
    {:else if taken(g.at)}
      {@const m = memberOf(g)}
      <!-- A swap lands on a tile that is still occupied: a small ghost in the tile's corner, so both letters read. -->
      <g data-state="ghost-offset" opacity="0.85">
        <circle cx={c.x - 28} cy={c.y + 30} r="19" fill="var(--parchment)" fill-opacity="0.9" stroke="var(--ink)" stroke-width="3" stroke-dasharray="6 5" />
        {#if m}
          <foreignObject x={c.x - 28 - 15} y={c.y + 30 - 15} width="30" height="30">
            <MemberBadge def={m} size={30} />
          </foreignObject>
        {:else}
          <text x={c.x - 28} y={c.y + 40} text-anchor="middle" font-size="24" fill="var(--ink)" font-family="Georgia, serif">{tokenOf(g)}</text>
        {/if}
      </g>
    {:else}
    {@const m = memberOf(g)}
    <circle cx={c.x} cy={c.y - 8} r="32" fill="var(--parchment)" fill-opacity="0.45" stroke="var(--ink)" stroke-width="4" stroke-dasharray="9 7" />
    {#if m}
      <g data-state="ghost-member" opacity="0.7">
        <foreignObject x={c.x - 24} y={c.y - 8 - 24} width="48" height="48">
          <MemberBadge def={m} size={48} />
        </foreignObject>
      </g>
    {:else}
      <text x={c.x} y={c.y + 4} text-anchor="middle" font-size="34" fill="var(--ink)" opacity="0.6" font-family="Georgia, serif">{tokenOf(g)}</text>
    {/if}
    {/if}
  {/each}

  {#each badges as b, i (i)}
    {@const o = cellOrigin(b.at)}
    {#if b.kind === 'kill'}
      <g transform="translate({o.x + 82} {o.y + 66}) scale(0.85)">
        <circle r="19" fill="var(--ink)" stroke="var(--parchment)" stroke-width="3.5" />
        <path d="M-10 1a10 10 0 1 1 20 0v3h-3.5v5h-13v-5H-10z" fill="var(--parchment)" />
        <circle cx="-3.6" cy="-1" r="2.8" fill="var(--ink)" />
        <circle cx="3.6" cy="-1" r="2.8" fill="var(--ink)" />
      </g>
    {:else if b.kind === 'habit'}
      <!-- A habit decided here (AH-6): a small star on the tile's top-left. -->
      <g data-state="habit-badge" transform="translate({o.x + 20} {o.y + 20})">
        <circle r="16" fill="var(--habit)" stroke="var(--parchment)" stroke-width="3" />
        <path d="M0 -9 L2.6 -2.8 L9 -2.4 L4.2 1.8 L5.6 8 L0 4.6 L-5.6 8 L-4.2 1.8 L-9 -2.4 L-2.6 -2.8 Z" fill="var(--parchment)" />
      </g>
    {:else if b.kind === 'unharmed'}
      <!-- A warded hit (AH-6): a calm shield, never the red ring. -->
      <g data-state="unharmed-badge" transform="translate({o.x + 80} {o.y + 20})">
        <circle r="16" fill="var(--overlay-shield)" stroke="var(--parchment)" stroke-width="3" />
        <path d="M0 -9 L8 -5 V1 C8 6 4 9 0 11 C-4 9 -8 6 -8 1 V-5 Z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" />
      </g>
    {:else}
      <rect x={o.x + 38} y={o.y + 4} width="58" height="30" rx="15" fill={FILL[b.kind]} stroke="var(--parchment)" stroke-width="3" />
      <text x={o.x + 67} y={o.y + 26} text-anchor="middle" font-size="24" font-weight="bold" fill="#fff" font-family="var(--mono)">{b.text}</text>
    {/if}
  {/each}
</g>
