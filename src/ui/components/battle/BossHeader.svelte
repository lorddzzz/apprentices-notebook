<script lang="ts">
  import { RIVALS } from '$data/rivals';
  import type { EnemyId } from '$data/types';
  import type { UnitView } from '../../../app/view';
  import { foeHeaderKind } from '../board/fightArt';

  interface Props {
    /** The foes on the board; the bosses and rivals among them get a name and HP bar (K-18). */
    units: UnitView[];
    /** The active rule's gauge ("Heat 3/5"), when there is one. */
    rule?: string | null;
    /** Reading a rival: opens the rival sheet. A true boss has no sheet and is not a button. */
    onread?: (unit: UnitView) => void;
  }

  let { units, rule = null, onread }: Props = $props();

  // The kind is "is a rival" (`RIVALS` membership), never the boss flag: a boss-flagged rival and
  // Lamplighter both get the rival header (FT-D8).
  const heads = $derived(
    units.flatMap((u) => {
      if (u.kind !== 'enemy' || !u.alive) return [];
      const kind = foeHeaderKind(u.def as EnemyId);
      return kind ? [{ unit: u, kind }] : [];
    }),
  );
  /** The header has little room: a named rival shows the person, the full title is in the label. */
  const shortLabel = (u: UnitView): string => RIVALS[u.def as keyof typeof RIVALS]?.person ?? u.name;
  /** "Gerrit Velt, Lamplighter" for a named rival; the plain title otherwise. */
  const label = (u: UnitView): string => {
    const person = RIVALS[u.def as keyof typeof RIVALS]?.person;
    return person ? `${person}, ${u.name}` : u.name;
  };
</script>

<!-- The header's second line: name, HP and the room's rule. One line each, 20 px tall. -->
{#each heads as { unit: b, kind } (b.id)}
  {#snippet line()}
    <span class="name">{shortLabel(b)}</span>
    <span class="bar" role="img" aria-label="{label(b)}: {b.hp} of {b.maxHp} HP">
      <span class="fill" style:width="{(100 * b.hp) / b.maxHp}%"></span>
    </span>
    <span class="hp">{b.hp}/{b.maxHp}</span>
    {#if rule}<span class="rule" data-testid="boss-rule">{rule}</span>{/if}
  {/snippet}
  {#if kind === 'rival' && onread}
    <button
      type="button"
      class="head rival"
      data-testid="boss-header"
      data-kind={kind}
      aria-label="Read {label(b)}"
      onclick={() => onread(b)}
    >
      {@render line()}
    </button>
  {:else}
    <div class="head" data-testid="boss-header" data-kind={kind}>{@render line()}</div>
  {/if}
{/each}

<style>
  .head {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 13px;
    text-align: left;
  }
  button.head {
    min-height: 28px;
    cursor: pointer;
  }
  button.head:focus-visible {
    outline: 3px solid var(--select);
    outline-offset: 1px;
  }
  .name {
    flex: none;
    max-width: 58%;
    overflow: hidden;
    font-family: var(--font-hand-small);
    font-style: italic;
    font-size: 15px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .bar {
    flex: 1;
    min-width: 28px;
    height: 10px;
    border: 2px solid currentColor;
    border-radius: 6px;
    overflow: hidden;
  }
  .fill {
    display: block;
    height: 100%;
    background: var(--danger);
    transition: width 220ms ease;
  }
  .hp {
    flex: none;
    font-family: var(--mono);
    font-size: 12px;
  }
  .rule {
    flex: none;
    font-style: italic;
    opacity: 0.85;
    white-space: nowrap;
  }
</style>
