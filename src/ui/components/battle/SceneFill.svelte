<script lang="ts">
  import { firstArt } from '../board/art';
  import { FIGHT_KITS, type FightArtContext, fightArtIds } from '../board/fightArt';

  /** T19b. The room's scene behind the whole arena, so spare height never shows a flat band. */
  interface Props {
    /** The room's district and arena flag. Without a district there is nothing to paint. */
    kit?: FightArtContext;
  }

  let { kit }: Props = $props();

  const theme = $derived(kit?.district ? FIGHT_KITS[kit.district] : undefined);
  const art = $derived(
    kit?.district ? firstArt(fightArtIds(kit.district, { kind: 'scene' }, kit.arena)) : null,
  );
  const focal = $derived<readonly [number, number]>(theme?.sceneFocal ?? [0.5, 0.5]);
</script>

{#if kit?.district}
  <!-- Muted like the board's own scene: the board's lit panel stays the thing to read. -->
  <div
    class="fill"
    data-testid="scene-fill"
    data-scene={art ? 'art' : 'wash'}
    style:background-image={art ? `url("${art.url}")` : undefined}
    style:background-position="{focal[0] * 100}% {focal[1] * 100}%"
    style:--wash={theme?.tileTone ?? 'var(--ink-soft)'}
    aria-hidden="true"
  ></div>
{/if}

<style>
  .fill {
    position: absolute;
    inset: 0;
    bottom: var(--scene-bottom, 0px);
    z-index: -1;
    background-color: color-mix(in srgb, var(--wash) 16%, transparent);
    background-repeat: no-repeat;
    background-size: cover;
    opacity: 0.5;
    pointer-events: none;
  }
</style>
