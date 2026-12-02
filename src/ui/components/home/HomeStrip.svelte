<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Route } from '../../../app/routes';
  import { artUrl } from '../../art/registry';
  import AppHeader, { type ArtId, type HeaderVariant } from '../common/AppHeader.svelte';
  import MenuSheet from '../common/MenuSheet.svelte';

  /**
   * UH-0. The home rooms' header: an AppHeader (world home) carrying a painted strip. The height
   * is AppHeader's `variant` ('study' 88, 'subroom' 64), never inferred from the strip id.
   * Without art the header is the flat home-world colour; a `fallback` snippet, when given, is
   * painted behind the header's content in its place (the Study's StudyScene, a later pack).
   */
  interface Props {
    strip: ArtId;
    title: string;
    back?: { to: Route; label: string };
    right?: Snippet;
    fallback?: Snippet;
    variant?: Extract<HeaderVariant, 'study' | 'subroom'>;
    /** A caller that mounts MenuSheet itself (AtticHeader) passes this; otherwise HomeStrip does. */
    menu?: { open: boolean; onopen: () => void };
  }

  let { strip, title, back, right, fallback, variant = 'subroom', menu }: Props = $props();

  // The positioned wrapper below would become the sheet's containing block, so the sheet is its
  // sibling: it then covers the screen like every other Sheet.
  let ownOpen = $state(false);
  const headerMenu = $derived(
    menu ?? {
      open: ownOpen,
      onopen: () => {
        ownOpen = true;
      },
    },
  );

  const showFallback = $derived(fallback !== undefined && artUrl(strip) === null);
</script>

<div class="home-strip" class:with-fallback={showFallback} data-testid="home-strip">
  {#if showFallback && fallback}
    <div class="fallback" aria-hidden="true">{@render fallback()}</div>
  {/if}
  <AppHeader {variant} {title} {back} {right} {strip} menu={headerMenu} />
</div>
{#if !menu}<MenuSheet open={ownOpen} onclose={() => (ownOpen = false)} />{/if}

<style>
  .home-strip {
    position: relative;
    flex: none;
  }
  .fallback {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }
  /* The header's own background would hide the fallback layer behind it. */
  .with-fallback :global(.app-header) {
    background: transparent;
  }
</style>
