<script lang="ts">
  interface Props {
    size: number;
  }

  let { size }: Props = $props();
</script>

<!-- The Sestante's crest: a set square over a pencil line. One tint (currentColor) plus the district ink; vector, so it needs no art. -->
<svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" data-crest-art="cartographers">
  <path d="M8 74H88" stroke="#768890" stroke-width="5" stroke-linecap="round" stroke-dasharray="9 7" />
  <path d="M16 14V68H70Z" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round" />
  <path d="M30 40V54H44Z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" />
</svg>
