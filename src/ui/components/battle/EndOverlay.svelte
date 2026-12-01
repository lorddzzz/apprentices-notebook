<script lang="ts" module>
  import type { EndSummary } from '../../../app/endSummary';

  export type { EndSummary };

  /** What the inspection rules let the overlay name: a null `witnessed` means nothing is masked (Lab). */
  export interface EndInspection {
    witnessed: ReadonlySet<string> | null;
  }
</script>

<script lang="ts">
  import Button from '../common/Button.svelte';

  interface Props {
    phase: 'won' | 'lost';
    /** The real next action ("Gather the spoils", "See what is lost", "Play again"). */
    label: string;
    oncontinue: () => void;
    onlog: () => void;
    /** Derived before `finishBattle`; a missing field is left out. */
    summary?: EndSummary | null;
    inspection?: EndInspection | null;
  }

  let { phase, label, oncontinue, onlog, summary = null }: Props = $props();

  const won = $derived(phase === 'won');
</script>

<!--
  FT-23: replaces the bottom stack (party, actions, footer) so the final board stays fully visible
  above it. Its height is the stack's, so the board does not change size when the fight ends.
-->
<div
  class="end"
  class:lost={!won}
  data-testid="end-overlay"
  data-phase={phase}
  role="dialog"
  aria-label={won ? 'Victory' : 'Defeat'}
>
  <div class="text">
    <h2 data-testid="end-result">{won ? 'The party wins' : 'The party is wiped out'}</h2>
    {#if summary?.note}<p class="note" data-testid="end-note">{summary.note}</p>{/if}
    {#if summary?.decided}<p class="line" data-testid="end-decided">{summary.decided}</p>{/if}
    {#if summary?.firsts?.length}
      <p class="line firsts" data-testid="end-firsts">
        <span class="tag">First time</span>
        {summary.firsts.join(', ')}
      </p>
    {/if}
    {#if summary?.carried?.length}
      <p class="line" data-testid="end-carried">
        <span class="tag">{won ? 'Carried' : 'Carried, lost with the party'}</span>
        {summary.carried.join(', ')}
      </p>
    {/if}
  </div>
  <div class="buttons">
    <Button variant="quiet" label="Log" onclick={onlog} />
    <Button {label} onclick={oncontinue} testid="continue" />
  </div>
</div>

<style>
  .end {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: var(--space-2);
    height: var(--end-h, 188px);
    padding: var(--space-2) var(--space-3);
    border: 2px solid var(--ink);
    border-radius: var(--radius);
    background: var(--parchment);
    color: var(--ink);
    box-shadow: 0 6px 20px rgba(43, 33, 24, 0.35);
  }
  .lost {
    border-color: var(--danger);
    border-style: double;
    border-width: 5px;
  }
  .text {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  h2 {
    margin: 0 0 2px;
    font-size: 21px;
    font-weight: normal;
  }
  p {
    margin: 0;
    font-size: 14px;
    line-height: 1.3;
  }
  .note {
    font-family: var(--font-hand-small);
    font-style: italic;
    font-size: 16px;
  }
  .tag {
    font-variant: small-caps;
    color: var(--ink-soft);
    margin-right: 4px;
  }
  .firsts {
    color: var(--ink);
  }
  .firsts .tag {
    padding: 0 6px;
    border: 1.5px solid var(--gold);
    border-radius: 9px;
    background: var(--gold);
    color: var(--ink);
    font-weight: bold;
  }
  .buttons {
    display: flex;
    flex: none;
    gap: var(--space-2);
    justify-content: flex-end;
  }
</style>
