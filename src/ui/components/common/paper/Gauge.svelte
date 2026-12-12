<script lang="ts">
  let { kind, value, max }: { kind: 'HP' | 'Charge'; value: number; max: number } = $props();
</script>

<span class="gauge" class:charge={kind === 'Charge'} role="img" aria-label="{kind} {value} of {max}">
  <svg width={kind === 'HP' ? 52 : 40} height="10" viewBox="0 0 60 10" preserveAspectRatio="none"
    fill="currentColor" aria-hidden="true">
    <path d="M1 1.5L59 1L58 8.5L2 9Z" stroke="currentColor" fill="none" />
    <svg aria-hidden="true" width={max ? 60 * Math.min(1, value / max) : 0} height="10" overflow="hidden">
      <path d="M2 3L58 2L57 7L3 7.5Z" />
    </svg>
    {#each Array(Math.max(0, max - 1)) as _, i (i)}
      <path transform="translate({60 * (i + 1) / max} 0)" d="M.6 2L-.6 8" stroke="var(--home-paper)" stroke-width="1.5" />
    {/each}
  </svg>
  {value}/{max}
</span>

<style>
  .gauge {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    vertical-align: middle;
    font-size: var(--type-sm);
    color: var(--accent);
  }
  .charge {
    color: var(--m-ink);
  }
</style>
