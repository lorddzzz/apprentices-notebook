<script lang="ts">
  import type { InventionLibrary, Spell, SpellKey } from '$engine';
  import { armFromSheet, type SpellChipModel } from '../../../app/spellChip';
  import Sheet from '../common/Sheet.svelte';
  import SpellCard from '../common/SpellCard.svelte';

  interface Props {
    open: boolean;
    /** Whose spells these are, for the title. */
    who: string;
    spells: { spell: Spell; charges: number; usable: boolean }[];
    chip: SpellChipModel;
    onchoose: (key: SpellKey) => void;
    onclose: () => void;
    /** The household's inventions, so an invented step reads as its method. */
    inventions?: InventionLibrary;
  }

  let { open, who, spells, chip, onchoose, onclose, inventions = {} }: Props = $props();

  function pick(key: SpellKey): void {
    if (armFromSheet(chip, key, onchoose)) onclose();
  }
</script>

<Sheet {open} title="{who}'s spells" {onclose}>
  <ul class="spells" data-testid="spell-sheet">
    {#each spells as { spell, charges, usable } (spell.key)}
      <li>
        <button
          type="button"
          class="row"
          class:active={chip.active === spell.key}
          class:unusable={!usable}
          aria-disabled={!usable}
          aria-pressed={chip.active === spell.key}
          data-testid="spell-row"
          onclick={() => pick(spell.key)}
        >
          <SpellCard {spell} {inventions} size="row" detail charges={{ left: charges, max: spell.charges }} />
          {#if !usable}<span class="why">{charges > 0 ? 'Already acted' : 'No charges left'}</span>{/if}
        </button>
      </li>
    {/each}
  </ul>
</Sheet>

<style>
  .spells {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    min-height: 56px;
    padding: var(--space-1) var(--space-2);
    border: 2px solid var(--line);
    border-radius: var(--radius);
    background: var(--parchment-dark);
    color: var(--ink);
    font-family: var(--font-serif);
    text-align: left;
    cursor: pointer;
  }
  .row.active {
    border-color: var(--select);
    box-shadow: 0 0 0 2px var(--select);
  }
  .row.unusable {
    border-style: dashed;
    opacity: 0.55;
    cursor: default;
  }
  .row:focus-visible {
    outline: 3px solid var(--select);
    outline-offset: 1px;
  }
  .why {
    margin-left: auto;
    font-size: var(--type-xs);
    font-style: italic;
  }
</style>
