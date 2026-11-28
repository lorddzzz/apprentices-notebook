<script lang="ts">
  interface Props {
    size: number;
  }

  let { size }: Props = $props();
</script>

<!-- The Fog Arches' crest: an arch over a pier cap. One tint (currentColor) plus the district ink; vector, so it needs no art. -->
<svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" data-crest-art="bridges">
  <path d="M14 70V54a34 34 0 0 1 68 0v16" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round" />
  <path d="M48 20v8" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" />
  <rect x="6" y="70" width="84" height="12" rx="2" fill="#596D79" stroke="currentColor" stroke-width="4" stroke-linejoin="round" />
  <path d="M30 82v8M66 82v8" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" />
</svg>
