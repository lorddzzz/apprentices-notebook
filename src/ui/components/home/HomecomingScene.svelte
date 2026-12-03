<script lang="ts">
  import type { DistrictId } from '$data';
  import ArtImage from '../../art/ArtImage.svelte';
  import { homecomingWash } from './homecomingWash';

  /**
   * UH-14. The homecoming scene (750×380, UH-D8): one shared painting, the lamp warm again and the
   * wet coat on the hook. The district's rain-light tints the art plane only (`[data-district]`
   * tokens); the page around it keeps the home colours. Without art: a gradient plus a coat and
   * lamp drawn in vector.
   */
  interface Props {
    district: DistrictId;
  }

  let { district }: Props = $props();

  // DR2-J2: a colour wash over the shared painting plus the district's own one-line motif.
  const wash = $derived(homecomingWash(district));
</script>

<div class="plane" data-world="home" data-district={district} data-testid="homecoming-scene">
  <ArtImage id="scenes/home/homecoming" fit="cover" class="art">
    {#snippet fallback()}
      <svg class="vector" viewBox="0 0 375 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="375" height="190" fill="var(--home-wall)" />
        <rect y="140" width="375" height="50" fill="var(--home-wood-dark)" />
        <circle cx="290" cy="70" r="70" fill="var(--home-lamp)" opacity="0.18" />
        <circle cx="290" cy="70" r="34" fill="var(--home-lamp)" opacity="0.3" />
        <path d="M290 0v44" stroke="var(--home-wood)" stroke-width="2" />
        <path d="M274 56q16-22 32 0l-4 12h-24z" fill="var(--home-lamp)" />
        <path d="M70 28v10" stroke="var(--home-wood)" stroke-width="3" />
        <circle cx="70" cy="40" r="4" fill="var(--home-wood)" />
        <path d="M52 46q18-8 36 0l8 80q-26 10-52 0z" fill="var(--district-dark)" />
        <path d="M60 60q10 40 4 62" stroke="var(--district-light)" stroke-width="1.5" fill="none" opacity="0.5" />
      </svg>
    {/snippet}
  </ArtImage>
  <div class="tint" style:background={wash.background} style:opacity={wash.opacity}></div>
  {#if wash.motif}
    <p class="motif" style:background={wash.scrim} data-testid="homecoming-motif">{wash.motif}</p>
  {/if}
</div>

<style>
  .plane {
    position: relative;
    flex: none;
    height: 190px;
    overflow: hidden;
    border-radius: var(--radius);
    background: var(--home-wall);
  }
  .plane :global(.art),
  .vector {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .tint {
    position: absolute;
    inset: 0;
    mix-blend-mode: soft-light;
    pointer-events: none;
  }
  .motif {
    position: absolute;
    inset: auto 0 0;
    margin: 0;
    padding: 22px var(--space-3) 8px;
    font-size: 13px;
    font-style: italic;
    letter-spacing: 0.02em;
    color: #f1e6cc;
    text-shadow: 0 1px 2px rgb(0 0 0 / 60%);
    pointer-events: none;
  }
</style>
