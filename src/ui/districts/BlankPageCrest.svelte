<script lang="ts">
  interface Props {
    size: number;
  }

  let { size }: Props = $props();
</script>

<!-- The drawn pages' crest (plan Proposal 4): a blank page with a folded corner. Vector; Pack 6 may replace it. -->
<svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" data-crest-art="inkedPage">
  <path d="M7 4h13l5 5v19H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
  <path d="M20 4v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
</svg>
