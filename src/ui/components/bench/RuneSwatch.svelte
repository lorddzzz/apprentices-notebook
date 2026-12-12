<script lang="ts">
  import type { RuneRef } from '$data';
  import type { InventionLibrary } from '$engine';
  import { artUrl } from '../../art/registry';
  import RuneGlyph from '../RuneGlyph.svelte';

  interface Props {
    rune: RuneRef;
    inventions: InventionLibrary;
    size: number;
    dim?: boolean;
  }

  let { rune, inventions, size, dim = false }: Props = $props();
  const chip = artUrl('props/home/rune-swatch');
</script>

<span style:width="{size}px" style:background-image={chip ? `url("${chip}")` : undefined}>
  <RuneGlyph {rune} {inventions} {dim} size={chip ? size - 6 : size} />
</span>

<style>
  span {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    background-size: contain;
  }
</style>
