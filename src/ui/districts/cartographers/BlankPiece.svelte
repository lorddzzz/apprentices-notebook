<script lang="ts">
  import { tornEdge } from './look';

  interface Props {
    data: unknown;
    size: number;
  }

  let { size }: Props = $props();
  const k = $derived(size / 100);
  const EDGE = tornEdge(6);
</script>

<!--
  Erased space (UD-12): no tile at all. Nothing is filled: a torn outline with a bitten notch in one
  corner and the bare page showing through. Pencil is dashed and thin, ink solid and heavy; this is
  neither, an absence with a notch. It holds nothing and nobody can stand on it.
-->
<g transform="scale({k})" data-piece-art="cartographers:blank">
  <path d={EDGE} fill="none" stroke="var(--ink-soft)" stroke-width="2.5" stroke-linejoin="round" opacity="0.8" />
  <path d="M6 6H34L6 34Z" fill="var(--parchment)" stroke="var(--ink-soft)" stroke-width="2.5" stroke-linejoin="round" />
  <path d="M40 66L66 40" stroke="var(--ink-soft)" stroke-width="2" stroke-linecap="round" opacity="0.6" />
</g>
