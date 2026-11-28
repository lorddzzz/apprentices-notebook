<script lang="ts">
  import type { Trip } from '$engine';
  import { parseInkedState } from '$engine/drawing';
  import type { BannerProps } from '..';
  import TermBanner from '../inkQuarter/TermBanner.svelte';

  let { battle, trip, log }: BannerProps = $props();

  /** The drawn trip as the lent terms shape reads it: the terms live one level down, in `inner`. */
  const view = $derived.by((): Trip | null => {
    if (!trip || trip.district !== 'inkedPage' || !trip.kit) return null;
    const own = parseInkedState(trip.kit.state);
    if (own.drawing.shape !== 'inkQuarter:terms') return null;
    return { ...trip, district: 'inkQuarter', kit: { ...trip.kit, state: own.inner } };
  });
</script>

<!-- The signed term of a drawn page that lends the Ink Quarter's terms (UD-15b): the same banner, fed the lent state. -->
{#if view}
  <TermBanner {battle} trip={view} {log} />
{/if}
