<script lang="ts">
  interface Props {
    readout: { n: number; total: number; text: string } | null;
    onspeedup: () => void;
  }

  let { readout, onspeedup }: Props = $props();

  // A step with nothing to number (a silent one) keeps the last line up instead of flickering.
  let last: Props['readout'] = null;
  const shown = $derived.by(() => {
    if (readout) last = readout;
    return last;
  });
</script>

{#if shown}
  <!-- The board's tap-faster surface too (FT-D4): a tap here speeds the chain up. -->
  <button type="button" class="readout" data-testid="readout" onclick={onspeedup}>
    <span class="text">Step {shown.n} of {shown.total} · {shown.text}</span>
  </button>
{/if}

<style>
  .readout {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    width: 100%;
    height: var(--message-h, 40px);
    padding: 3px var(--space-2);
    border: 0;
    border-left: 3px solid var(--gold);
    background: color-mix(in srgb, var(--ink) 86%, transparent);
    color: var(--parchment);
    font-family: var(--mono);
    font-size: var(--type-xs);
    line-height: 1.15;
    text-align: left;
    pointer-events: auto;
    cursor: pointer;
  }
  /* The message line is two lines tall (T19c): a long step wraps before it is cut. */
  .text {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
  }
</style>
