<script lang="ts">
  interface Props {
    size: number;
  }

  let { size }: Props = $props();
</script>

<!-- The Klokhof's crest: a bell on a rope. One tint (currentColor) and ink; readable at 24 px. -->
<svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" data-crest-art="foundry">
  <path d="M48 4V24" fill="none" stroke="#B19060" stroke-width="6" stroke-linecap="round" stroke-dasharray="7 4" />
  <path
    d="M48 22C58 22 63 29 63 39C63 58 72 66 80 82L16 82C24 66 33 58 33 39C33 29 38 22 48 22Z"
    fill="currentColor"
    stroke="#B19060"
    stroke-width="5"
    stroke-linejoin="round"
  />
  <path d="M33 56H63M29 66H67" fill="none" stroke="#B19060" stroke-width="4" stroke-linecap="round" />
  <rect x="12" y="80" width="72" height="9" rx="4.5" fill="currentColor" stroke="#B19060" stroke-width="4" />
  <circle cx="48" cy="92" r="3" fill="#B19060" />
</svg>
