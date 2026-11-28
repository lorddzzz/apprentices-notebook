<script lang="ts">
  import { motionScale, prefs } from '../../../app/prefs.svelte';

  /**
   * UH-D9. The gold "A first for the notebook" bar: each verified first is written in, one
   * `--dur-quick` after the other; a tap shows them all; reduced motion shows all at once. Every
   * line is in the page from the start (hidden lines keep their room), so nothing jumps.
   */
  interface Props {
    lines: string[];
  }

  let { lines }: Props = $props();

  let shown = $state(1);
  const all = $derived(prefs.reduced ? lines.length : Math.min(shown, lines.length));

  $effect(() => {
    const n = lines.length;
    if (prefs.reduced || n <= 1) return;
    const step = Math.max(60, 250 * motionScale());
    let i = 1;
    const id = setInterval(() => {
      i += 1;
      shown = Math.max(shown, i);
      if (i >= n) clearInterval(id);
    }, step);
    return () => clearInterval(id);
  });
</script>

{#if lines.length}
  <button
    type="button"
    class="firsts"
    data-testid="firsts"
    data-shown={all}
    onclick={() => (shown = lines.length)}
  >
    <span class="label">A first for the notebook</span>
    <ul>
      {#each lines as line, i (line)}
        <li class:on={i < all} aria-hidden={i >= all}>{line}</li>
      {/each}
    </ul>
  </button>
{/if}

<style>
  .firsts {
    display: block;
    width: 100%;
    min-height: var(--tap);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--gold);
    border-left: 4px solid var(--gold);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--gold) 14%, var(--parchment));
    color: var(--ink);
    text-align: left;
    font: inherit;
    cursor: pointer;
  }
  .label {
    display: block;
    margin-bottom: 2px;
    color: var(--ink-soft);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    font-family: var(--font-script);
    font-size: 20px;
    opacity: 0;
    transform: translateY(3px);
    transition:
      opacity var(--dur-quick) ease-out,
      transform var(--dur-quick) ease-out;
  }
  li.on {
    opacity: 1;
    transform: none;
  }
  @media (prefers-reduced-motion: reduce) {
    li {
      transition: none;
      transform: none;
    }
  }
</style>
