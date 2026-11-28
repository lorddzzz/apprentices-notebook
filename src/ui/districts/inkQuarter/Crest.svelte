<script lang="ts">
  interface Props {
    size: number;
  }

  let { size }: Props = $props();
</script>

<!-- Verloren Corner's crest: a stamped envelope corner. One tint (currentColor) plus the district ink; vector, so it needs no art. -->
<svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" data-crest-art="inkQuarter">
  <path d="M10 22h76v54H10z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" />
  <path d="M10 22l38 28 38-28" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" />
  <circle cx="68" cy="62" r="17" fill="#A28D6D" stroke="currentColor" stroke-width="5" />
  <path d="M61 68V60a7 7 0 0 1 14 0v3" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" />
</svg>
