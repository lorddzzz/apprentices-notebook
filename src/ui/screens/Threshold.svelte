<script lang="ts">
  import { DISTRICTS } from '$data';
  import { parseBoard } from '$engine';
  import { game } from '../../app/instance';
  import { go, router } from '../../app/router.svelte';
  import { planThreshold, thresholdRoom } from '../../app/threshold';
  import { threshold } from '../../app/threshold.svelte';
  import { placeInText } from '../../app/tripviews';
  import { artUrl } from '../art/registry';
  import BattleView from '../components/battle/BattleView.svelte';
  import { CELL, cellOrigin } from '../components/board/geometry';
  import ActionButton from '../components/common/ActionButton.svelte';
  import AppHeader from '../components/common/AppHeader.svelte';
  import ThresholdIntro from '../components/trip/ThresholdIntro.svelte';
  import { crestFor } from '../districts';

  const d = $derived(router.params.get('d'));
  const plan = $derived(planThreshold(game.profile, d));
  const session = $derived(threshold.session);
  const burnt = $derived(threshold.solved && threshold.district !== null);
  const gate = $derived(threshold.district ? DISTRICTS[threshold.district] : null);
  const room = $derived(threshold.district ? (thresholdRoom(threshold.district) ?? null) : null);

  // The desk belongs to the letter's starting square, even during a shove or a replay.
  const desk = $derived(
    threshold.district === 'inkQuarter' && room
      ? parseBoard(room.board).units.find((u) => u.def === 'letter')?.at
      : undefined,
  );
  const deskArt = artUrl('props/inkQuarter/sorting-desk');
  const letterArt = artUrl('props/inkQuarter/sealed-letter');

  // UT-D1: the intro shows first, again for another route or room; Retry keeps the live room.
  // The intro is "entered" only for the route and room it was entered on.
  let enteredKey = $state<string | null>(null);
  const roomKey = $derived(`${d}|${threshold.district}|${game.saveGeneration}`);
  const entered = $derived(enteredKey === roomKey);
  $effect(() => {
    threshold.load(d);
  });

  // However the screen is left (Leave, the back gesture), the room is forgotten: the next visit
  // starts fresh with the current lattices (K-22).
  $effect(() => () => threshold.leave());

  function leave(): void {
    threshold.leave();
    go('map');
  }
</script>

<div class="threshold" data-testid="threshold">
  {#if burnt && gate}
    <section class="moment" data-testid="threshold-solved">
      <h1>The gate burns</h1>
      <p class="line">"{gate.line}"</p>
      <p class="owner">The way to {placeInText(gate.name)} is open.</p>
      <ActionButton onclick={leave} testid="threshold-map">Back to the map</ActionButton>
    </section>
  {:else if session && room && threshold.district && (plan.ok || threshold.won)}
    {@const district = threshold.district}
    <section class="stage" data-district={district} class:office={desk && deskArt && letterArt}>
      {#if desk && deskArt && letterArt}
        {@const origin = cellOrigin(desk)}
        {@const surface = session.view.tiles[desk.y * session.view.width + desk.x]}
        <!-- Both the intro and the live board use these local SVG filters. The grid is
             below the units. The envelope follows the moving figure, clear of its HP. -->
        <svg width="0" height="0" aria-hidden="true">
          <defs>
            <filter id="office-desk" color-interpolation-filters="sRGB">
              <feImage href={deskArt} x={origin.x} y={origin.y} width={CELL} height={CELL} />
              <!-- Let a cast on the desk show its field state and timer. -->
              {#if surface?.state}
                <feComponentTransfer><feFuncA type="linear" slope="0.25" /></feComponentTransfer>
              {/if}
              <feComposite in2="SourceGraphic" operator="over" />
            </filter>
            <filter id="office-letter" color-interpolation-filters="sRGB">
              <feImage href={letterArt} x="14" y="-4" width="72" height="72" />
            </filter>
          </defs>
        </svg>
      {/if}
      <AppHeader
        variant="city"
        title={room.name}
        subtitle={DISTRICTS[district].name}
        crest={crestFor(district)}
      >
        {#snippet right()}
          <button type="button" class="tap" data-testid="threshold-leave" onclick={leave}>
            &larr; Leave
          </button>
          {#if entered}
            <button type="button" class="tap" data-testid="threshold-retry" onclick={() => threshold.retry()}>
              Retry
            </button>
          {/if}
        {/snippet}
      </AppHeader>
      {#if entered}
        {#key session}
          {#snippet top()}
            <p class="goal" data-testid="threshold-goal"><b>{room.goalText}</b> {room.note}</p>
          {/snippet}
          <BattleView
            {session}
            {top}
            artDistrict={district}
            continueLabel={session.state.phase === 'won' ? 'Onward' : 'Retry'}
            oncontinue={() => threshold.finish()}
          />
        {/key}
      {:else}
        <ThresholdIntro {district} {room} {session} onenter={() => (enteredKey = roomKey)} />
      {/if}
    </section>
  {:else if !plan.ok}
    <section class="moment" data-testid="threshold-note">
      <h1>Nothing to try here</h1>
      <p>{plan.why}</p>
      <ActionButton onclick={() => go('map')} testid="threshold-back">Back to the map</ActionButton>
    </section>
  {/if}
</div>

<style>
  .threshold {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .stage {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
  }
  .office :global([data-layer="tiles"]) {
    filter: url(#office-desk);
  }
  .office :global([data-figure="foes/inkQuarter/letter"] image) {
    filter: url(#office-letter);
  }
  .stage[data-district="inkQuarter"] :global(.title) {
    font-size: 16px;
  }
  .tap {
    min-width: 44px;
    min-height: 44px;
    padding: 0 var(--space-1);
    border: 0;
    background: none;
    color: inherit;
    font: 15px Georgia, serif;
    cursor: pointer;
  }
  .goal {
    margin: 0;
    padding: 0 var(--space-2);
    color: var(--ink-soft);
    font-size: 13px;
    font-style: italic;
  }
  .goal b {
    color: var(--ink);
    font-style: normal;
  }
  .moment {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    padding: 18vh var(--space-4) var(--space-4);
    text-align: center;
  }
  h1 {
    margin: 0;
    font-size: 22px;
  }
  .line {
    margin: 0;
    font-style: italic;
    font-size: 18px;
  }
  .owner {
    margin: 0;
    color: var(--ink-soft);
  }
  .moment :global(.action) {
    min-height: 52px;
    min-width: 220px;
  }
</style>
