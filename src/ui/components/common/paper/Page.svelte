<script lang="ts">
  import type { Snippet } from 'svelte';
  import { artUrl } from '../../../art/registry';

  let { children }: { children: Snippet } = $props();
  const leaf = artUrl('ui-plates/shared/ledger-leaf');
</script>

<div class="leaf" style:background-image={leaf ? `url("${leaf}")` : undefined}>
  {@render children()}
</div>

<style>
  .leaf {
    padding: 2px 12px 10px 16px;
    border: 1px solid var(--line);
    border-radius: 2px 5px 8px 2px;
    background: var(--home-paper) center / 100% 100% no-repeat;
    box-shadow: 0 2px var(--home-paper-deep), 0 3px 4px #43282429;
    font: var(--type-md)/1.25 var(--font-serif);
    font-variant-numeric: lining-nums tabular-nums;
    color: var(--home-ink);
  }

  .leaf :global(.paper-table) {
    width: 100%;
    border-collapse: collapse;
    text-align: center;
  }
  .leaf :global(.paper-table th) {
    padding: 3px 4px;
    font-size: var(--type-sm);
    font-weight: normal;
    font-variant-caps: all-small-caps;
    letter-spacing: 0.05em;
    color: var(--home-ink-soft);
    background: #8c4c1d0d;
  }
  .leaf :global(.paper-table td) {
    padding: 6px 4px;
    border-block: 1px solid var(--line);
  }
  .leaf :global(.paper-table :is(th,td):first-child) {
    text-align: left;
  }
  .leaf :global(.paper-table :is(th,td) + :is(th,td)) {
    border-left: 1px solid #8c4c1d33;
  }
</style>
