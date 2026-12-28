<script lang="ts">
  import { onMount } from 'svelte';
  import { watchThreeFingers } from '../../../app/playtest/gesture';
  import { logger } from '../../../app/playtest/instance';
  import { settings } from '../../../app/playtest/settings.svelte';
  import ActionButton from '../common/ActionButton.svelte';
  import PlaytestPanel from './PlaytestPanel.svelte';

  /** The playtest logger over the whole game (BL-138). `App` mounts it only when a key is set. */
  let layer = $state<HTMLElement>();

  const time = (iso: string): string =>
    new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  onMount(() => {
    void logger.start();
    const stop = watchThreeFingers(window, {
      onland: () => logger.land(),
      ontap: () => void logger.tap(),
      onfail: () => logger.letGo(),
      ignore: (target) => logger.phase !== 'idle' || (target instanceof Node && (layer?.contains(target) ?? false)),
    });
    const back = (): void => {
      if (document.visibilityState === 'visible') void logger.flush();
    };
    // Keys pressed in here stay here: an open sheet below would otherwise answer Escape and Tab.
    layer?.addEventListener('keydown', (e) => e.stopPropagation());
    window.addEventListener('online', back);
    document.addEventListener('visibilitychange', back);
    return () => {
      stop();
      window.removeEventListener('online', back);
      document.removeEventListener('visibilitychange', back);
    };
  });
</script>

<div class="layer" bind:this={layer} data-world="system">
  {#if logger.phase === 'writing'}
    <PlaytestPanel {logger} />
  {:else if logger.phase === 'hidden'}
    <button type="button" class="tab" onclick={() => logger.show()} data-testid="playtest-back">
      Back to the note
    </button>
  {:else if logger.phase === 'idle' && logger.unfinished}
    <div class="offer" role="status" data-testid="playtest-unfinished">
      <p>Unfinished note from {time(logger.unfinished.createdAt)}</p>
      <div class="row">
        <ActionButton kind="quiet" danger label="Throw away" onclick={() => logger.discardUnfinished()} testid="playtest-unfinished-drop" />
        <ActionButton label="Finish it" onclick={() => logger.resumeUnfinished()} testid="playtest-unfinished-open" />
      </div>
    </div>
  {:else if logger.phase === 'idle' && settings.now.backup}
    <button type="button" class="tab" onclick={() => logger.press()} data-testid="playtest-start">
      Note
    </button>
  {/if}
</div>

<style>
  .layer {
    color: var(--ink);
    font-family: var(--font-serif);
  }
  .tab {
    position: fixed;
    right: 0;
    top: 50%;
    z-index: 50;
    min-width: var(--tap);
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border: 2px solid var(--ink);
    border-right: 0;
    border-radius: var(--radius) 0 0 var(--radius);
    background: var(--parchment);
    color: var(--ink);
    font-family: var(--font-serif);
    font-size: var(--type-sm);
    cursor: pointer;
  }
  .tab:focus-visible {
    outline: 3px solid var(--select);
    outline-offset: 2px;
  }
  .offer {
    position: fixed;
    right: var(--space-3);
    bottom: calc(var(--safe-bottom) + var(--space-3));
    left: var(--space-3);
    z-index: 50;
    padding: var(--space-3);
    border: 2px solid var(--ink);
    border-radius: var(--radius);
    background: var(--parchment);
    box-shadow: var(--shadow-2);
  }
  .offer p {
    margin: 0 0 var(--space-2);
    font-size: var(--type-md);
  }
  .row {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
  }
</style>
