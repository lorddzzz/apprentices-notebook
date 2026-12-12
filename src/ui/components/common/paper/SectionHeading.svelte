<script lang="ts">
  import type { Snippet } from 'svelte';
  import Stamp from './Stamp.svelte';

  let { children, stamp }: { children: Snippet; stamp: 'book' | 'party' } = $props();
</script>

<span class="heading">
  <Stamp kind={stamp} />
  {@render children()}
  <svg class="divider" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
    <path fill="currentColor" d="M0 3Q37 1 100 3Q46 4 0 3M18 5L85 4L48 5Z" />
  </svg>
</span>

<style>
  .heading {
    display: flex;
    width: 100%;
    min-height: var(--tap);
    align-items: center;
    gap: 8px;
    color: var(--home-wood-dark);
    font: var(--type-lg)/1.2 var(--font-serif);
    font-variant-caps: all-small-caps;
    letter-spacing: 0.06em;
  }
  .divider {
    flex: 1;
    min-width: 12px;
    height: 6px;
    color: var(--accent);
    opacity: 0.7;
  }
</style>
