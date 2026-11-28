<script lang="ts">
  interface Props {
    data: unknown;
    size: number;
  }

  let { size }: Props = $props();
  const k = $derived(size / 100);
  const HEX = 'M50 10L84 30V70L50 90 16 70V30z';
</script>

<!--
  The standing order (IQ-15): a hexagonal ink-blue stamp (outline) with a falling drop (glyph), "whoever stands here at
  dusk is marked". The drop and box are the Ink mark's colour so the two read as cause and effect.
-->
<g transform="scale({k})" data-piece-art="inkQuarter:order">
  <path d={HEX} fill="var(--parchment)" fill-opacity="0.55" />
  <path d={HEX} fill="none" stroke="var(--m-ink)" stroke-width="6" stroke-linejoin="miter" />
  <path d="M50 24l21.5 12.5v27L50 76 28.5 63.5v-27z" fill="none" stroke="var(--m-ink)" stroke-width="2.5" stroke-dasharray="4 3" />
  <path d="M50 30C42 44 38 50 38 58a12 12 0 0 0 24 0c0-8-4-14-12-28z" fill="var(--m-ink)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" />
</g>
