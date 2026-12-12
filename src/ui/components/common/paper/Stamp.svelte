<script lang="ts">
  let { kind }: { kind: 'book' | 'party' } = $props();
</script>

<svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="var(--accent)"
  stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true">
  <g transform="rotate(-9 16 16)">
    <path d="M16 1.6C35 1 35 30 16 30.4C-3 31 -3 2 16 1.6Z" />
    <circle cx="16" cy="16" r="12" stroke-width=".8" stroke-dasharray="18 2 6 1 44 4" />
    {#if kind === 'book'}
      <path d="M16 12Q12 9 8 10V21Q12 20 16 23Q20 20 24 21V10Q20 9 16 12V23" />
      <path d="M19 14L22 13M19 17L22 16M10 13L13 14" stroke-width="1" />
    {:else}
      <circle cx="16" cy="12" r="3" />
      <path d="M11 22Q11 17 16 17T21 22ZM10 12a2.5 2.5 0 1 0 0 5M22 12a2.5 2.5 0 1 1 0 5M8 20l1 -1M24 20l-1 -1" />
    {/if}
  </g>
</svg>
