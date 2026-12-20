<script lang="ts">
  import { artUrl } from '../../art/registry';

  interface Props {
    data: unknown;
    size: number;
  }

  let { data, size }: Props = $props();
  const k = $derived(size / 100);
  const turntable = artUrl('tiles/shared/turntable');
  const mirrored = $derived(
    typeof data === 'object' && data !== null && 'direction' in data && data.direction === 'counterclockwise',
  );
</script>

<!-- Return to sender has no direction today. Keep its clockwise sweep by default. -->
<g transform="scale({k})" data-piece-art="inkQuarter:return">
  <g transform={mirrored ? 'translate(100 0) scale(-1 1)' : undefined}>
    {#if turntable}
      <image href={turntable} x="5" y="5" width="90" height="90" />
    {:else}
      <circle cx="50" cy="50" r="40" fill="var(--parchment)" fill-opacity="0.55" />
      <circle cx="50" cy="50" r="40" fill="none" stroke="var(--ink)" stroke-width="6" />
      <circle cx="50" cy="50" r="32" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="4 3" />
      <path d="M34 66V42a14 14 0 0 1 28 0v10" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M52 46l10 12 10-12z" fill="var(--ink)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" />
    {/if}
  </g>
</g>
