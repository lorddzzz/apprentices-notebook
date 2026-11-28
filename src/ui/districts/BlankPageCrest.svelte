<script lang="ts">
  interface Props {
    size: number;
  }

  let { size }: Props = $props();
</script>

<!--
  The drawn pages' crest (plan Proposal 4): a blank page with a folded corner and one inked line, never
  the Seam's. 96×96, one tint (currentColor) and the district ink; vector, so it needs no art.
-->
<svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" data-crest-art="inkedPage">
  <path d="M20 8h38l18 18v62H20z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" />
  <path d="M58 8v18h18" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round" />
  <path d="M32 60h32" fill="none" stroke="#867A72" stroke-width="7" stroke-linecap="round" />
</svg>
