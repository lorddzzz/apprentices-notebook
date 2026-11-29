<script lang="ts">
  import type { Drawing } from '$data';
  import { EMPTY_SLOT, slotName } from '../../../app/drawing';

  interface Props {
    slots: (Drawing | null)[];
    slot: 0 | 1 | 2;
    onslot: (slot: 0 | 1 | 2) => void;
  }

  let { slots, slot, onslot }: Props = $props();
  const SLOTS = [0, 1, 2] as const;
</script>

<div class="tabs">
  {#each SLOTS as s (s)}
    {@const d = slots[s] ?? null}
    <button
      type="button"
      class="tab"
      class:on={slot === s}
      class:empty={d === null}
      aria-pressed={slot === s}
      data-testid="drawing-page-{s}"
      onclick={() => onslot(s)}
    >
      <span class="which">{slotName(s)}</span>
      <span class="what">{d === null ? EMPTY_SLOT : d.name}</span>
    </button>
  {/each}
</div>

<style>
  .tabs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-2);
  }
  /* Inked pages: solid frame and ink name. Pencilled (blank) pages: dashed, italic. */
  .tab {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: var(--tap);
    height: var(--tap);
    padding: 0 var(--space-2);
    border: 2px solid var(--ink);
    border-radius: var(--radius);
    background: var(--parchment-dark);
    color: var(--ink);
    font: 13px Georgia, serif;
    text-align: left;
    cursor: pointer;
    overflow: hidden;
  }
  .tab.empty {
    border-style: dashed;
    border-color: var(--ink-faint);
  }
  .on {
    background: var(--parchment);
    box-shadow: inset 0 -3px 0 var(--lamp);
  }
  .which {
    font-size: 10px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--ink-soft);
  }
  .what {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 12px;
  }
  .empty .what {
    font-family: var(--hand);
    font-size: 13px;
    font-style: italic;
    color: var(--ink-soft);
  }
  .tab:focus-visible {
    outline: 3px solid var(--select);
  }
</style>
