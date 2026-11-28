<script lang="ts">
  import SeamCrest from './seam/SeamCrest.svelte';

  interface Props {
    size: number;
  }

  let { size }: Props = $props();
</script>

<!-- The Underjoin's fallback crest (plan Proposal 4): the Seam's crest with a dashed lower line. Vector. -->
<span class="under" style:width="{size}px" style:height="{size}px" data-crest-art="lowerSeam">
  <SeamCrest {size} />
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" class="line">
    <path d="M4 30h24" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round" />
  </svg>
</span>

<style>
  .under {
    position: relative;
    display: inline-block;
  }
  .line {
    position: absolute;
    inset: 0;
  }
</style>
