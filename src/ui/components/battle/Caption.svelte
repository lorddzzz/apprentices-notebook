<script lang="ts">
  interface Props {
    text: string;
    tone: 'hint' | 'event' | 'warn';
    /** False once the fight has ended: the result has its own status region, so this one stays silent. */
    live?: boolean;
  }

  let { text, tone, live = true }: Props = $props();
</script>

<!-- T19c: the message line under the header, two lines tall whatever the tone, so a hint or a
     warning fits and the board never shifts when the text changes length. It is no control. -->
<div class="caption {tone}" data-testid="caption" role={live ? 'status' : undefined} aria-live={live ? 'polite' : undefined}>
  <span class="text">{text}</span>
</div>

<style>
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
