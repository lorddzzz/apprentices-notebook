<script lang="ts">
  import { roomsOf, tripParty } from '$engine';
  import { endSummaryFor } from '../../app/endSummary';
  import { game } from '../../app/instance';
  import BattleView from '../components/battle/BattleView.svelte';
  import PocketSheet from '../components/pocket/PocketSheet.svelte';
  import { PocketController } from '../components/pocket/pocketController.svelte';
  import { pocketSourceFor } from '../components/pocket/pocketSource';
  import { roomLineFor } from '../districts';

  // The save says "fight"; the live battle is built from it (also after a reload).
  $effect(() => {
    game.ensureBattle();
  });

  const session = $derived(game.battle);
  // The strip follows the party's slots, not whoever the battle listed first.
  const slots = $derived(tripParty(game.profile));
  const trip = $derived(game.save.trip);
  const district = $derived(trip?.district);
  // The heart room is the district's arena (FT-D7): a boss fights on the arena floor.
  const arena = $derived(trip ? (roomsOf(trip)[trip.encounter]?.heart ?? false) : false);
  // The inspection rules (RV-8): what the household has witnessed, null when nothing is masked.
  const inspection = $derived({ witnessed: new Set<string>(game.profile.witnessed) });
  // The end overlay's lines, from the finished fight and the save as it is before `finishBattle`.
  const summary = $derived(
    session?.over
      ? endSummaryFor({
          state: session.state,
          log: session.log,
          carried: trip?.loot,
          known: game.save.profile.named,
        })
      : null,
  );
  // A district's line under the header (the canals' bonus pick, CN-10).
  const RoomLine = $derived(roomLineFor(game.save.trip?.district));

  // The pocket notebook (FT-27): the header's icon toggles it, BattleView hands the sheet its state.
  const pocketController = new PocketController();
  const source = $derived(pocketSourceFor(game.save.profile, session?.projectedLog ?? null));
  $effect(() => () => pocketController.dispose());
</script>

{#if session}
  {#key session}
    <BattleView
      {session}
      {slots}
      {district}
      {arena}
      {inspection}
      {summary}
      continueLabel={session.state.phase === 'lost' ? 'See what is lost' : 'Gather the spoils'}
      oncontinue={() => game.finishBattle()}
    >
      {#snippet top()}
        {#if RoomLine && trip}<RoomLine {trip} view={session.view} />{/if}
      {/snippet}
      {#snippet pocket(open, close)}
        <PocketSheet
          controller={pocketController}
          {open}
          context="fight"
          primaryLabel="Back to the fight"
          {source}
          onclose={close}
        />
      {/snippet}
    </BattleView>
  {/key}
{:else if game.inking}
  <p class="inking" data-testid="inking">
    {game.inkFailed ? 'The room would not ink.' : 'inking the room…'}
  </p>
  {#if game.inkFailed}
    <div class="failed">
      <button type="button" data-testid="ink-retry" onclick={() => game.retryInking()}>Try again</button>
      <button type="button" data-testid="ink-home" onclick={() => game.leaveInking()}>Home</button>
    </div>
  {/if}
{/if}

<style>
  .inking {
    margin: 0;
    padding: calc(var(--space-4) + var(--safe-top)) var(--space-4) var(--space-4);
    font-family: var(--hand);
    font-size: 20px;
    text-align: center;
    color: var(--ink-soft);
  }
  .failed {
    display: flex;
    justify-content: center;
    gap: var(--space-3);
  }
  .failed button {
    min-width: 96px;
    min-height: 44px;
    font-family: var(--font-hand-small);
    font-style: italic;
    font-size: 18px;
    color: var(--ink);
    background: none;
    border: 0;
    border-bottom: 2px solid var(--ink);
    cursor: pointer;
  }
</style>
