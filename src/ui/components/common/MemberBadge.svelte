<script lang="ts">
  import type { ApprenticeDef } from '$data';
  import ArtImage from '../../art/ArtImage.svelte';
  import type { ArtId } from '../../art/registry';
  import ApprenticeToken from './ApprenticeToken.svelte';

  /**
   * UF-0: the shared member badge. A round crop of the apprentice's portrait (`portraits/shared/<id>`)
   * with a thin rim in their hue. With no portrait it falls back to a hue-rimmed circle holding the
   * token shape and no letter (P-f). Decorative unless `label` is set.
   */
  interface Props {
    def: Pick<ApprenticeDef<string>, 'id' | 'look' | 'name' | 'token'>;
    /** 'strip' (22 px) and 'ledger' (18 px) are the named sizes; a number is used as is. */
    size?: 'strip' | 'ledger' | number;
    /** Set to label the badge on its own; otherwise it sits next to the name and is hidden from AT. */
    label?: boolean;
  }

  let { def, size = 'strip', label = false }: Props = $props();

  const PX = { strip: 22, ledger: 18 } as const;
  const px = $derived(typeof size === 'number' ? size : PX[size]);
  // Thin rim at the small sizes, a touch heavier above 20 px.
  const rim = $derived(px < 20 ? 1.5 : 2);
  const id = $derived(`portraits/shared/${def.id}` as ArtId);
  // The fallback is the token shape with its letter left out: an empty token draws no glyph.
  const bare = $derived({ ...def, token: '' });
  const box = $derived(
    `width:${px}px;height:${px}px;color:var(--hue-${def.look.hue});--rim:${rim}px`,
  );
</script>

{#snippet inner()}
  <ArtImage id={id} fit="cover" alt={label ? def.name : ''} class="crop">
    {#snippet fallback()}
      <span class="bare"><ApprenticeToken def={bare} size={px} /></span>
    {/snippet}
  </ArtImage>
{/snippet}

{#if label}
  <span class="badge" role="img" aria-label={def.name} data-hue={def.look.hue} style={box}>
    {@render inner()}
  </span>
{:else}
  <span class="badge" aria-hidden="true" data-hue={def.look.hue} style={box}>
    {@render inner()}
  </span>
{/if}

<style>
  .badge {
    position: relative;
    display: inline-flex;
    flex: none;
    overflow: hidden;
    vertical-align: middle;
    border-radius: 50%;
    background: var(--parchment-dark);
  }
  .badge::after {
    content: '';
    position: absolute;
    inset: 0;
    border: var(--rim) solid currentColor;
    border-radius: 50%;
    pointer-events: none;
  }
  .badge :global(img.crop) {
    display: block;
    width: 100%;
    height: 100%;
  }
  .bare {
    display: grid;
    place-items: center;
  }
</style>
