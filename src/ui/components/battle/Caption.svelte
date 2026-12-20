<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Beat } from '../../../app/beats';

  interface Props {
    text: string;
    tone: 'hint' | 'event' | 'warn';
    /** False once the fight has ended: the result has its own status region, so this one stays silent. */
    live?: boolean;
    notice?: Beat | null;
    playback?: Snippet;
  }

  let { text, tone, live = true, notice = null, playback }: Props = $props();
</script>

<!-- T19c: the message line under the header, two lines tall whatever the tone, so a hint or a
     warning fits and the board never shifts when the text changes length. It is no control. -->
{#if playback}
  <div class="playback" class:announcing={notice !== null}>
    {@render playback()}
    {#if notice}
      <span
        class="notice"
        class:first={notice.first}
        data-testid="beat-card"
        data-kind={notice.kind}
        data-first={notice.first}
        role="status"
      >{notice.kind === 'compound' ? 'Compound' : 'Burst'}: {notice.name}</span>
    {/if}
  </div>
{:else}
  <div class="caption {tone}" data-testid="caption" role={live ? 'status' : undefined} aria-live={live ? 'polite' : undefined}>
    <span class="text">{text}</span>
  </div>
{/if}

<style>
  .playback {
    position: relative;
  }
  .announcing :global(.readout) {
    padding-top: 19px;
  }
  .announcing :global(.readout .text) {
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }
  .notice {
    position: absolute;
    top: 4px;
    left: calc(3px + var(--space-2));
    right: var(--space-2);
    overflow: hidden;
    color: var(--parchment);
    font: bold var(--type-xs)/1.15 var(--font-serif);
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
  }
  .notice.first {
    color: var(--gold);
  }
  .caption {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    width: 100%;
    height: var(--message-h, 40px);
    padding: 3px var(--space-2);
    border-left: 3px solid var(--world-line, var(--line));
    background: color-mix(in srgb, var(--world-bg, var(--parchment)) 88%, transparent);
    color: var(--world-fg, var(--ink));
    font-family: var(--font-serif);
    font-size: var(--type-xs);
    line-height: 1.15;
    pointer-events: none;
  }
  .text {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
  }
  .event {
    border-left-color: var(--f-source);
    font-style: italic;
  }
  .warn {
    border-left-color: var(--danger);
    border-left-width: 5px;
    font-weight: bold;
  }
</style>
