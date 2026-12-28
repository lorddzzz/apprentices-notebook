<script lang="ts">
  import { onMount } from 'svelte';
  import ActionButton from '../ui/components/common/ActionButton.svelte';
  import Toasts from '../ui/components/common/Toasts.svelte';
  import TransitionLayer from '../ui/components/home/TransitionLayer.svelte';
  import OrientationHint from '../ui/components/shell/OrientationHint.svelte';
  import Bench from '../ui/screens/Bench.svelte';
  import Cleared from '../ui/screens/Cleared.svelte';
  import Codex from '../ui/screens/Codex.svelte';
  import Combat from '../ui/screens/Combat.svelte';
  import Credits from '../ui/screens/Credits.svelte';
  import Crossroads from '../ui/screens/Crossroads.svelte';
  import Desk from '../ui/screens/Desk.svelte';
  import DrawingTable from '../ui/screens/DrawingTable.svelte';
  import Handover from '../ui/screens/Handover.svelte';
  import Loot from '../ui/screens/Loot.svelte';
  import CityMap from '../ui/screens/Map.svelte';
  import Study from '../ui/screens/Study.svelte';
  import Threshold from '../ui/screens/Threshold.svelte';
  import TripPage from '../ui/screens/TripPage.svelte';
  import Wiped from '../ui/screens/Wiped.svelte';
  import { resolveScreen } from './flow';
  import { game } from './instance';
  import { settings } from './playtest/settings.svelte';
  import { go, router } from './router.svelte';
  import { shellMode } from './shell';
  import { toast } from './toasts.svelte';

  let size = $state({ w: window.innerWidth, h: window.innerHeight });
  let hintDismissed = $state(false);
  const shell = $derived(shellMode(size.w, size.h));

  // `go('study')` resolves into the trip (or the wipe) when one is active, so the label names that.
  const backLabel = $derived(game.save.trip ? 'Back to the trip' : game.wipe ? 'Back to the wipe summary' : 'Back to the Study');

  const resolved = $derived(resolveScreen(router.route, game.save.trip, game.wipe, game.save.lastTrip, game.save.profile));

  onMount(() => {
    if (game.recovered) {
      toast(
        game.older
          ? 'This notebook is from an older edition. Starting a fresh one; the old text is kept.'
          : 'The saved notebook could not be read. Starting fresh; the old text is kept.',
        'warn',
      );
    }
  });

  function downloadRetainedSave(): void {
    const url = URL.createObjectURL(new Blob([game.exportText()], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'apprentices-notebook.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  // The trip (or a pending wipe) decides the screen; rewrite the URL to match without piling up history.
  $effect(() => {
    if (!game.refusal && resolved.redirect) go(resolved.redirect, undefined, { replace: true });
  });
</script>

<svelte:window onresize={() => (size = { w: window.innerWidth, h: window.innerHeight })} />

{#snippet loadFailed()}
  <div class="load-failed" role="alert" data-testid="load-failed">
    <p>This page could not load. Your notebook is untouched.</p>
    <ActionButton testid="load-failed-study" label={backLabel} onclick={() => go('study')} />
  </div>
{/snippet}

<div class="shell" class:column={shell.mode === 'column'}>
<main>
  {#if game.refusal}
    <section class="refusal" aria-labelledby="refusal-title">
      <h1 id="refusal-title">Your notebook is safe</h1>
      <p>This notebook is too large for this edition to open. Your saved text has been kept in place.</p>
      <p>{game.refusal}</p>
      <button type="button" class="tap" onclick={downloadRetainedSave}>Download saved notebook</button>
    </section>
  {:else if resolved.screen === 'study'}
    <Study />
  {:else if resolved.screen === 'codex'}
    <Codex />
  {:else if resolved.screen === 'bench'}
    <Bench />
  {:else if resolved.screen === 'desk'}
    <Desk />
  {:else if resolved.screen === 'drawingTable'}
    <DrawingTable />
  {:else if resolved.screen === 'gallery'}
    {#await import('../ui/screens/Gallery.svelte') then { default: Gallery }}
      <Gallery />
    {:catch}
      {@render loadFailed()}
    {/await}
  {:else if resolved.screen === 'lab'}
    {#await import('../ui/screens/Lab.svelte') then { default: Lab }}
      <Lab />
    {:catch}
      {@render loadFailed()}
    {/await}
  {:else if resolved.screen === 'battle'}
    <Combat />
  {:else if resolved.screen === 'loot'}
    <Loot />
  {:else if resolved.screen === 'crossroads'}
    <Crossroads />
  {:else if resolved.screen === 'cleared'}
    <Cleared />
  {:else if resolved.screen === 'wiped'}
    <Wiped />
  {:else if resolved.screen === 'tripPage'}
    <TripPage />
  {:else if resolved.screen === 'map'}
    <CityMap />
  {:else if resolved.screen === 'threshold'}
    <Threshold />
  {:else if resolved.screen === 'handover'}
    <Handover />
  {:else if resolved.screen === 'credits'}
    <Credits />
  {/if}
  <TransitionLayer screen={resolved.screen} />
  <Toasts />
</main>
{#if settings.now.key}
  <!-- Offline before the logger was ever loaded, the game goes on without it. -->
  {#await import('../ui/components/playtest/PlaytestLayer.svelte').catch(() => null) then layer}
    {#if layer}<layer.default />{/if}
  {/await}
{/if}
{#if shell.hint && !hintDismissed}
  <OrientationHint ondismiss={() => (hintDismissed = true)} />
{/if}
</div>

<style>
  .load-failed {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    height: 100%;
    padding: var(--space-4);
    text-align: center;
    color: var(--ink);
  }
  .shell {
    position: relative;
    height: 100%;
  }
  /* No transform or contain here: either would turn the household drag ghost's position: fixed into column-relative (UE-9). */
  .shell.column {
    position: absolute;
    inset: 0;
    width: min(100%, 480px);
    height: min(100%, 1000px);
    margin: auto;
    box-shadow: 0 0 24px rgba(0, 0, 0, 0.45);
  }
  main {
    position: relative;
    height: 100%;
    padding: var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left);
    background: var(--parchment);
    overflow: hidden;
  }
  /* The Study is wood to the glass: its safe-area padding shows the desk (top plank, bottom plank), not paper. */
  main:has(> :global(.study)) {
    background: linear-gradient(var(--wood-dark) 50%, #3a281c 50%);
    /* DR3-11: the Study's door slot takes the home-indicator inset itself, so no empty band of desk
       sits under the door card. */
    padding-bottom: 0;
  }
  /* DR3-17: the trip map runs its wall to the screen's foot; no parchment band shows under it. */
  main:has(> :global(.map)) {
    padding-bottom: 0;
    background: var(--wall);
  }
  .refusal {
    height: 100%;
    overflow-y: auto;
    padding: var(--space-4);
    overflow-wrap: anywhere;
  }
  .refusal button {
    min-height: 44px;
    max-width: 100%;
    margin-top: var(--space-3);
    padding: var(--space-3);
  }
</style>
