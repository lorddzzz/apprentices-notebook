<script lang="ts">
  interface Props {
    size: number;
  }

  let { size }: Props = $props();
</script>

<!-- The Thermae's crest: a scalloped cloud over a mosaic tile. One tint (currentColor) plus the district ink; vector, so it needs no art. -->
<svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" data-crest-art="bathhouses">
  <rect x="12" y="52" width="72" height="34" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" />
  <path d="M12 69h72M48 52v34" stroke="currentColor" stroke-width="5" />
  <rect x="15" y="55" width="30" height="11" fill="#5F8482" />
  <rect x="51" y="72" width="30" height="11" fill="#5F8482" />
  <path d="M22 54a11 11 0 0 1 2-21 15 15 0 0 1 27-6 13 13 0 0 1 21 9 10 10 0 0 1 2 18z" fill="#5F8482" fill-opacity="0.35" stroke="currentColor" stroke-width="6" stroke-linejoin="round" />
</svg>
