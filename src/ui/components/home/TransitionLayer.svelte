<script lang="ts">
  import { onMount } from 'svelte';
  import type { Screen } from '../../../app/flow';
  import { prefs } from '../../../app/prefs.svelte';
  import { createTransitionController, type Transition } from '../../../app/transition';
  import ArtImage from '../../art/ArtImage.svelte';
  import type { ArtId } from '../../art/registry';

  /**
   * UH-13. The going-out and coming-home plates (UH-D6, D7). Watches the resolved screen; plays
   * only on a deliberate in-app navigation (transition.ts). Pointer-transparent: the first pointer
   * input anywhere dismisses it without being consumed, so the destination's first tap acts once.
   * The screen has already changed underneath; nothing here delays it.
   */
  interface Props {
    screen: Screen;
  }

  let { screen }: Props = $props();

  /** The tiling rain overlay (ui-plates). Not shipped yet: drop the file in and it appears. */
  const RAIN_LIGHT: ArtId = 'ui-plates/shared/rain-light';
  const PLATES: Record<Transition['kind'], ArtId> = {
    out: 'scenes/shared/transition-door',
    home: 'scenes/shared/transition-stair',
  };

  let current = $state<Transition | null>(null);

  const controller = createTransitionController({
    scheduler: {
      set: (fn, ms) => setTimeout(fn, ms),
      clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
    },
    env: () => ({ reduced: prefs.reduced, motion: prefs.motion }),
    onChange: (t) => {
      current = t;
    },
  });

  $effect(() => {
    controller.observe(screen);
  });

  onMount(() => {
    // Capture, passive, never stopped or prevented: the tap carries on to its target.
    const dismiss = (): void => controller.dismiss();
    window.addEventListener('pointerdown', dismiss, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', dismiss, { capture: true });
      controller.dismiss();
    };
  });
</script>

{#if current}
  <div
    class="layer {current.mode} {current.kind}"
    class:low={current.tone === 'low'}
    style:--ms="{current.ms}ms"
    data-testid="transition-layer"
    data-kind={current.kind}
    data-tone={current.tone}
    data-mode={current.mode}
    aria-hidden="true"
  >
    {#if current.mode === 'plate'}
      <div class="scene">
        <ArtImage id={PLATES[current.kind]} fit="cover" class="plate">
          {#snippet fallback()}
            <div class="fallback"></div>
          {/snippet}
        </ArtImage>
      </div>
      <div class="rain">
        <ArtImage id={RAIN_LIGHT} fit="cover" class="plate">
          {#snippet fallback()}
            <div class="rain-fallback"></div>
          {/snippet}
        </ArtImage>
      </div>
      <div class="dim"></div>
    {/if}
  </div>
{/if}

<style>
  .layer {
    position: absolute;
    inset: 0;
    z-index: 50;
    overflow: hidden;
    pointer-events: none;
    animation: plate-life var(--ms) linear both;
  }
  .scene,
  .rain,
  .dim {
    position: absolute;
    inset: 0;
  }
  .scene :global(.plate),
  .rain :global(.plate) {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  /* The fallbacks: cold light from the door going out, the warm lamp growing coming home. */
  .fallback {
    position: absolute;
    inset: 0;
  }
  .out .fallback {
    background:
      linear-gradient(90deg, transparent 20%, rgb(226 238 246 / 0.85) 50%, transparent 80%),
      linear-gradient(#1c2830, #3a4a54);
    animation: door-open var(--ms) ease-out both;
  }
  .home .fallback {
    background:
      radial-gradient(ellipse at 50% 70%, rgb(255 214 140 / 0.95), rgb(214 150 70 / 0.6) 45%, transparent 75%),
      linear-gradient(#2a2420, #4a3a2a);
    animation: lamp-grow var(--ms) ease-out both;
  }
  .rain-fallback {
    position: absolute;
    inset: 0;
    background: repeating-linear-gradient(
      100deg,
      transparent 0 14px,
      rgb(220 230 240 / 0.14) 14px 15px
    );
    animation: rain-fade var(--ms) linear both;
  }
  .dim {
    background: #000;
    opacity: 0;
  }
  /* A wipe comes home with the lamp turned low. */
  .low .dim {
    opacity: 0.4;
  }
  .fade {
    background: var(--parchment);
    animation: fade-out var(--ms) ease-out both;
  }
  @keyframes plate-life {
    0% {
      opacity: 0;
    }
    15% {
      opacity: 1;
    }
    70% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
  @keyframes fade-out {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
  @keyframes door-open {
    from {
      transform: scaleX(0.4);
    }
    to {
      transform: scaleX(1.4);
    }
  }
  @keyframes lamp-grow {
    from {
      transform: scale(0.7);
      opacity: 0.6;
    }
    to {
      transform: scale(1.2);
      opacity: 1;
    }
  }
  @keyframes rain-fade {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
</style>
