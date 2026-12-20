<script lang="ts">
  import type { MemberId } from '$data';
  import type { InventionLibrary, Spell, SpellKey } from '$engine';
  import { game } from '../../../app/instance';
  import { spellLine } from '../../../app/tripviews';
  import SpellCard from '../common/SpellCard.svelte';

  interface Props {
    spells: Spell[];
    /** Charges left per spell; defaults to each spell's maximum. */
    charges?: Record<SpellKey, number>;
    focus: SpellKey | null;
    onfocus: (key: SpellKey) => void;
    /** Whose lattice this is, for last trip's tallies (defaults to the Study's member). */
    member?: MemberId;
    /** The household's inventions, so an invented rune reads as its method. */
    inventions?: InventionLibrary;
  }

  let { spells, charges, focus, onfocus, member, inventions = {} }: Props = $props();

  const tallies = $derived(
    (game.save.lastTrip?.stats.spells ?? []).filter((t) => t.member === (member ?? game.member)),
  );
</script>

<ul class="spells" data-testid="spells">
  {#each spells as s (s.key)}
    {@const line = spellLine(
      tallies.find((t) => t.spell === s.key),
      s,
    )}
    <li>
      <button
        type="button"
        class="spell"
        class:focused={focus === s.key}
        aria-pressed={focus === s.key}
        onclick={() => onfocus(s.key)}
      >
        <SpellCard
          spell={s}
          {inventions}
          size="row"
          detail
          charges={{ left: charges?.[s.key] ?? s.charges, max: s.charges }}
        />
      </button>
      {#if line}<p class="last" data-testid="last-trip">{line}</p>{/if}
    </li>
  {:else}
    <li class="empty">No spell yet. A Source rune (Bolt, Splash, Touch, Vat) starts the flow.</li>
  {/each}
</ul>

<style>
  .spells {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .spell {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    min-height: var(--tap);
    padding: 2px var(--space-2);
    border: 1px solid transparent;
    border-radius: var(--radius);
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .spell.focused {
    border-color: var(--f-source);
    background: rgba(139, 58, 43, 0.1);
  }
  .last {
    margin: 0;
    padding: 0 var(--space-2) 2px calc(var(--space-2) + 46px);
    font-size: 12px;
    font-style: italic;
    color: var(--ink-faint);
  }
  .empty {
    padding: var(--space-2);
    font-size: 14px;
    color: var(--ink-soft);
  }
</style>
