<script lang="ts">
  import { onMount } from 'svelte';
  import OrientationHint from '../ui/components/shell/OrientationHint.svelte';
  import Toasts from '../ui/components/common/Toasts.svelte';
  import TransitionLayer from '../ui/components/home/TransitionLayer.svelte';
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
  import { go, router } from './router.svelte';
  import { shellMode } from './shell';
  import { toast } from './toasts.svelte';

  let size = $state({ w: window.innerWidth, h: window.innerHeight });
  let hintDismissed = $state(false);
  const shell = $derived(shellMode(size.w, size.h));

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
    {/await}
  {:else if resolved.screen === 'lab'}
    {#await import('../ui/screens/Lab.svelte') then { default: Lab }}
      <Lab />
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
{#if shell.hint && !hintDismissed}
  <OrientationHint ondismiss={() => (hintDismissed = true)} />
{/if}
</div>

<style>
  .shell {
    position: relative;
    height: 100%;
  }
  .shell.column {
    width: min(100%, 480px);
    height: min(100%, 1000px);
    margin: 0 auto;
    /* A column wider than the phone is a page on the ink desk: centred vertically too. */
    position: relative;
    top: 50%;
    transform: translateY(-50%);
    box-shadow: 0 0 24px rgba(0, 0, 0, 0.45);
    contain: layout;
  }
  main {
    position: relative;
    height: 100%;
    padding: var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left);
    background: var(--parchment);
    overflow: hidden;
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
