<script lang="ts">
  interface Props {
    size: number;
  }

  let { size }: Props = $props();
</script>

<!--
  The Underjoin's crest (plan Proposal 4): the Seam's stitched page with a dashed line under it, the
  lower floors. 96×96, one tint (currentColor) and the district ink; vector, so it needs no art.
-->
<svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" data-crest-art="lowerSeam">
  <path d="M22 8h52v58H22z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" />
  <path d="M48 8v58" fill="none" stroke="currentColor" stroke-width="7" stroke-dasharray="9 9" stroke-linecap="round" />
  <path d="M33 26l15 9-15 9M63 40l-15 9 15 9" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M8 86h80" fill="none" stroke="#8F9280" stroke-width="7" stroke-dasharray="12 8" stroke-linecap="round" />
</svg>
