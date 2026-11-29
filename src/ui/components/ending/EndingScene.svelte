<script lang="ts">
  import type { Snippet } from 'svelte';
  import ArtImage from '../../art/ArtImage.svelte';
  import MenuSheet from '../common/MenuSheet.svelte';

  /**
   * The ending's one scene (UA-27 `scenes/home/handover`, full bleed), or a night wash with a low
   * lamp glow when it is not shipped. `dim` is the Credits' darker pass over the same scene.
   * `menu` adds the only chrome the Handover has: the ⋯ (44×44) that opens the notebook menu.
   */
  interface Props {
    dim?: boolean;
    menu?: boolean;
    children: Snippet;
  }

  let { dim = false, menu = false, children }: Props = $props();
  let open = $state(false);
</script>

<div class="scene" class:dim data-testid="ending-scene">
  <div class="backdrop" aria-hidden="true">
    <ArtImage id="scenes/home/handover" fit="cover" class="art">
      {#snippet fallback()}
        <span class="wash"></span>
        <span class="glow"></span>
      {/snippet}
    </ArtImage>
  </div>
  <div class="content">{@render children()}</div>
  {#if menu}
    <button
      type="button"
      class="more"
      aria-label="Menu"
      aria-haspopup="dialog"
      aria-expanded={open}
      data-testid="header-menu"
      onclick={() => (open = true)}>&hellip;</button
    >
    <MenuSheet {open} onclose={() => (open = false)} />
  {/if}
</div>

<style>
  .scene {
    position: relative;
    height: 100%;
    overflow: hidden;
    background: var(--home-wall);
    color: var(--home-paper);
  }
  .backdrop {
    position: absolute;
    inset: 0;
  }
  .backdrop :global(.art) {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .dim .backdrop {
    filter: brightness(0.45);
  }
  .wash,
  .glow {
    position: absolute;
    inset: 0;
  }
  .wash {
    background: linear-gradient(var(--home-wood-deep), var(--home-wall) 60%, var(--home-wood-dark));
  }
  .glow {
    background: radial-gradient(60% 34% at 78% 22%, rgba(232, 176, 74, 0.38), transparent 70%);
  }
  .content {
    position: relative;
    height: 100%;
  }
  .more {
    position: absolute;
    top: calc(var(--space-1) + var(--safe-top));
    right: var(--space-1);
    min-width: var(--tap);
    min-height: var(--tap);
    border: 1px solid var(--world-line);
    border-radius: var(--radius);
    background: rgba(42, 29, 21, 0.55);
    color: var(--home-paper);
    font-size: 22px;
    cursor: pointer;
  }
  .more:focus-visible {
    outline: 3px solid var(--select);
  }
</style>
