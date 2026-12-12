<script lang="ts">
  import type { Snippet } from 'svelte';
  import { DISTRICTS, type DistrictId } from '$data';
  import type { EnemyId } from '$data/types';
  import { canUndoMove, castableSpells, findUnit, members, roomsOf, tripParty } from '$engine';
  import { rulePreview } from '$engine/rules';
  import type { BattleSession } from '../../../app/battle.svelte';
  import { basicOf } from '../../../app/battleInput';
  import { actionLabel } from '../../../app/describe';
  import { game } from '../../../app/instance';
  import { spellChipModel } from '../../../app/spellChip';
  import { inSlotOrder, type UnitView } from '../../../app/view';
  import DistrictBanners from '../../districts/DistrictBanners.svelte';
  import BattleBoard from '../board/BattleBoard.svelte';
  import { foeHeaderKind, largeHeadroom } from '../board/fightArt';
  import { fightStack, STRIP_H } from '../board/geometry';
  import RuleMeter from '../board/RuleMeter.svelte';
  import ActionBar from './ActionBar.svelte';
  import BeatCard from './BeatCard.svelte';
  import BossHeader from './BossHeader.svelte';
  import Caption from './Caption.svelte';
  import EndOverlay, { type EndInspection, type EndSummary } from './EndOverlay.svelte';
  import FightHeader from './FightHeader.svelte';
  import Footer from './Footer.svelte';
  import LogSheet from './LogSheet.svelte';
  import PartyStrip from './PartyStrip.svelte';
  import Readout from './Readout.svelte';
  import RivalSheet from './RivalSheet.svelte';
  import SceneFill from './SceneFill.svelte';
  import SpellSheet from './SpellSheet.svelte';
  import TrickBanner from './TrickBanner.svelte';

  interface Props {
    session: BattleSession;
    /** Replaces the default top bar (the Lab puts its scenario picker here). */
    top: Snippet;
    continueLabel: string;
    oncontinue: () => void;
    /** The party in slot order for the strip; a trip's own slots by default, the battle's order in the Lab. */
    slots?: readonly string[];
    /** A trip fight's room: the district (header, scene and tile art) and whether it is an arena. */
    district?: DistrictId;
    /**
     * The district whose painted figures, tiles and scene the board wears when there is no trip
     * chrome (DR3-34: a threshold room shows its party and pieces in the district's art).
     */
    artDistrict?: DistrictId;
    arena?: boolean;
    /** The end overlay's extra lines (FT-23); absent = just the result. */
    summary?: EndSummary | null;
    inspection?: EndInspection | null;
    /**
     * The pocket notebook's slot (FT-27 mounts the sheet here). It gets whether the notebook is
     * open and how to close it; the header's notebook icon toggles that state.
     */
    pocket?: Snippet<[boolean, () => void]>;
  }

  let {
    session,
    top,
    continueLabel,
    oncontinue,
    slots,
    district,
    artDistrict,
    arena = false,
    summary = null,
    inspection = null,
    pocket,
  }: Props = $props();

  let logOpen = $state(false);
  let showNext = $state(false);
  let sheetOpen = $state(false);
  let pocketOpen = $state(false);

  // The fight's chrome (header, dark world, full bleed) is a trip fight's; Lab and the Threshold
  // keep their own top and the parchment page.
  const chrome = $derived(district !== undefined);
  const trip = $derived(session.mode === 'trip' ? game.save.trip : null);
  const room = $derived((trip?.encounter ?? 0) + 1);
  const rooms = $derived(trip ? roomsOf(trip).length : 0);
  const kit = $derived(
    district ? { district, arena } : artDistrict ? { district: artDistrict, arena: false } : undefined,
  );

  const view = $derived(session.view);
  const battle = $derived(session.state);
  const input = $derived(session.input);
  const busy = $derived(session.busy);
  const selectedId = $derived(session.selected);
  const order = $derived(slots ?? (session.mode === 'trip' ? tripParty(game.profile) : undefined));
  const party = $derived(inSlotOrder(members(battle), order));
  // The rules' gauges are always on; the rest of "Next round" shows on request.
  const shapes = $derived(rulePreview(battle).flatMap((r) => [...r.shapes]));
  const meters = $derived(shapes.flatMap((sh) => (sh.kind === 'meter' ? [sh] : [])));
  // A gauge that spills over next round shows its warn tiles and harm rings unasked (BH-12).
  const danger = $derived(meters.some((m) => m.danger));
  const hasNext = $derived(
    view.tiles.some((t) => t.water) ||
      shapes.some((sh) => sh.kind !== 'meter') ||
      // Shapes a district adds in the app layer (the standing order's dusk marks, IQ-15).
      (session.overlay.next?.shapes.some((sh) => sh.kind !== 'meter') ?? false),
  );
  const selected = $derived.by(() => {
    const u = selectedId ? findUnit(battle, selectedId) : null;
    return u?.kind === 'member' ? u : null;
  });
  const spells = $derived(selected ? castableSpells(battle, selected.id) : []);
  const canBasic = $derived(
    !!selected && (basicOf(battle, selected.id)?.dirs.length ?? 0) > 0,
  );
  const canUndo = $derived(!!selected && canUndoMove(battle, selected.id));
  // The card is for a held beat; an ordinary step has none.
  const held = $derived.by(() => {
    const b = session.beat;
    return b && b.kind !== 'ordinary' ? { name: b.name, first: b.first, kind: b.kind } : null;
  });
  const chip = $derived(spellChipModel(spells, input));
  // The header's second line (FT-21): a boss or rival, with the room's rule when it has a gauge.
  const rule = $derived(meters[0] ? `${meters[0].label} ${meters[0].value}/${meters[0].max}` : null);
  const hasBoss = $derived(
    view.units.some((u) => u.kind === 'enemy' && u.alive && foeHeaderKind(u.def as EnemyId)),
  );
  // DR2-16: the board is anchored to the party strip; the wrap's spare height sits above it.
  // T19a: the message line moved out of the stage to sit under the header, so the stage no longer
  // spends `fightStack`'s caption strip: the wrap is measured 24 px taller to cancel it.
  let wrapW = $state(0);
  let wrapH = $state(0);
  const needsReach = $derived(hasNext || meters.length > 0);
  const stack = $derived(
    fightStack(wrapW, wrapH + STRIP_H, view.width, view.height, largeHeadroom(view.units), needsReach),
  );
  const stageH = $derived(stack.stageH - STRIP_H);
  const measured = $derived(wrapW > 0 && wrapH > 0);
  const ended = $derived(session.over && (battle.phase === 'won' || battle.phase === 'lost'));
  // Reading a rival (a tap on his header) is the same as tapping his tile with nothing selected.
  function readRival(u: UnitView): void {
    session.cancel();
    session.tapCell(u.pos);
  }
  // The sheet is open only while it makes sense: nobody is selected, or a chain plays, closes it.
  const sheetShown = $derived(sheetOpen && !busy && !!selected);
  const targeting = $derived(
    input.kind === 'aim' || input.kind === 'basic' || input.kind === 'confirm',
  );
  const right = $derived(
    busy
      ? 'skip'
      : battle.phase !== 'player'
        ? 'none'
        : input.kind === 'confirm'
          ? 'confirm'
          : targeting
            ? 'confirm-wait'
            : 'end',
  );
  const confirmLabel = $derived(
    input.kind === 'confirm' ? actionLabel(battle, input.preview.action) : '',
  );
  // D3, P42: the confirm button says so when the party would be hurt.
  const hurtsParty = $derived(input.kind === 'confirm' && input.preview.hurt.length > 0);
</script>

{#snippet status()}
  <BossHeader units={view.units} {rule} onread={readRival} />
{/snippet}

<section
  class="battle"
  class:fight={chrome}
  data-world={chrome ? 'city' : undefined}
  data-district={district}
>
  {#if chrome && district}
    <FightHeader
      {district}
      title={DISTRICTS[district].name}
      round={battle.round}
      {room}
      {rooms}
      busy={busy}
      onpocket={() => (pocketOpen = !pocketOpen)}
      status={hasBoss ? status : undefined}
    />
  {/if}
  <div class="body">
    <!-- Lab and Threshold put their own top here, and keep their boss line in flow; a trip fight's
         boss and rival line is the header's second line, its tricks overlay the board (FT-21). -->
    <div class="lead" class:legacy={chrome}>
      {@render top()}
      <DistrictBanners {battle} trip={session.mode === 'trip' ? game.save.trip : null} log={session.log} />
      {#if !chrome}<BossHeader units={view.units} {rule} />{/if}
    </div>

    <!-- T19a: the message line sits directly under the header; the board is anchored to the party
         strip below it, and the spare height is between them. -->
    <div class="arena" class:fight={chrome}>
      <SceneFill {kit} />
      <div class="message" data-testid="message">
        {#if busy}
          <Readout readout={session.readout} onspeedup={() => session.tapReadout()} />
        {:else}
          <Caption text={session.caption.text} tone={session.caption.tone} live={!ended} />
        {/if}
      </div>

      <div class="board-wrap" bind:clientWidth={wrapW} bind:clientHeight={wrapH}>
        <!-- The stage (the board) sits on the gauges strip, which sits on the party strip; the spare
             height is above it. Unmeasured, it fills the wrap. -->
        <div
          class="stage"
          class:fill={!measured}
          style:height={measured ? `${stageH}px` : undefined}
          style:bottom={measured ? `${stack.reach}px` : undefined}
          data-testid="board-stage"
        >
          <div class="board-box">
            <BattleBoard
              view={session.view}
              overlay={session.overlay}
              fx={session.fx}
              fxKey={session.fxKey}
              playbackActive={busy}
              minimal={busy}
              showNext={showNext || danger}
              {kit}
              markers={session.markers}
              beat={session.beat}
              speed={session.playback.speed}
              cellInputEpoch={() => session.cellInputEpoch}
              ontap={(at, pressedAt) => session.tapCell(at, pressedAt)}
              onhold={(at, pressedAt) => session.holdCell(at, pressedAt)}
            />
          </div>
          <div class="board-top">
            <TrickBanner tricks={session.overlay.tricks ?? []} />
          </div>
          <BeatCard beat={held} speed={session.playback.speed} onspeedup={() => session.tapReadout()} onskip={() => session.skip()} />
        </div>
        {#if meters.length > 0}
          <div class="meters">
            {#each meters as m, i (i)}
              <RuleMeter label={m.label} value={m.value} max={m.max} forecast={m.forecast} danger={m.danger} />
            {/each}
          </div>
        {/if}
        {#if hasNext}
          <button
            class="next"
            class:on={showNext}
            type="button"
            aria-pressed={showNext}
            data-testid="next-toggle"
            onclick={() => (showNext = !showNext)}
          >
            Next round
          </button>
        {/if}
      </div>
    </div>

    <!-- One stable status region, mounted for the whole fight, so the result is announced once. -->
    <p class="sr-only" role="status" data-testid="end-status">{ended ? (battle.phase === 'won' ? 'The party wins' : 'The party is wiped out') : ''}</p>
    {#if ended && (battle.phase === 'won' || battle.phase === 'lost')}
      <!-- FT-23: the end overlay takes the bottom stack's place; the board above stays whole. -->
      <EndOverlay
        phase={battle.phase}
        label={continueLabel}
        {oncontinue}
        onlog={() => (logOpen = true)}
        {summary}
        {inspection}
      />
    {:else}
    <!-- While a chain plays only the board (tap faster) and Skip answer; the rest is inert (FT-D4). -->
    <div class="stack-row" inert={busy}>
      <PartyStrip
        members={party}
        selected={selectedId}
        threatened={session.threatened}
        shown={busy ? view.units : null}
        onselect={(id) => session.selectMember(id)}
      />
    </div>

    <div class="stack-row actions-row" inert={busy}>
      <ActionBar
        member={selected}
        {spells}
        mode={input}
        {canBasic}
        {canUndo}
        onspell={(key) => session.chooseSpell(key)}
        onsheet={() => (sheetOpen = true)}
        onbasic={() => session.chooseBasic()}
        onundo={() => session.undoMove()}
      />
    </div>

    <Footer
      left={targeting && !busy ? 'cancel' : 'log'}
      {right}
      armed={session.armed}
      {confirmLabel}
      {hurtsParty}
      logLine={session.logLine}
      onlog={() => (logOpen = true)}
      oncancel={() => session.cancel()}
      onconfirm={() => session.confirm()}
      onendturn={() => session.endTurn()}
      onskip={() => session.skip()}
    />
    {/if}
  </div>
</section>

<RivalSheet view={session.rivalSheet} onclose={() => session.cancel()} />
<LogSheet open={logOpen} log={session.log} onclose={() => (logOpen = false)} />
<SpellSheet
  open={sheetShown}
  who={selected?.name ?? ''}
  {spells}
  {chip}
  onchoose={(key) => session.chooseSpell(key)}
  onclose={() => (sheetOpen = false)}
/>
{@render pocket?.(pocketOpen, () => (pocketOpen = false))}

<style>
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .battle {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
    padding: 0 var(--space-2) 16px;
  }
  /* The trip's fight: the city night world, edge to edge (the screen's safe padding is taken back
     so the header's own inset and the page colour reach the notch). Stack gaps are 12 (FT-D9). */
  .battle.fight {
    --header-lift: 0px;
    height: calc(100% + var(--safe-top) + var(--safe-bottom));
    margin: calc(-1 * var(--safe-top)) calc(-1 * var(--safe-right)) calc(-1 * var(--safe-bottom))
      calc(-1 * var(--safe-left));
    background: var(--world-bg);
    color: var(--world-fg);
    font-family: var(--font-serif);
  }
  .fight .body {
    gap: 12px;
    padding: 0 calc(var(--space-2) + var(--safe-right)) calc(12px + var(--safe-bottom))
      calc(var(--space-2) + var(--safe-left));
  }
  /* Lines not yet folded into the header or the board stay readable on a paper strip. */
  .legacy {
    border-radius: var(--radius);
    background: var(--parchment);
    color: var(--ink);
  }
  .lead:not(:has(*)) {
    display: none;
  }
  .stack-row {
    flex: none;
  }
  .actions-row[inert] {
    opacity: 0.55;
  }
  .board-top {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 4;
    pointer-events: none;
  }
  .meters {
    position: absolute;
    bottom: 2px;
    left: 2px;
    z-index: 2;
    display: flex;
    flex-direction: column;
    gap: 3px;
    max-width: calc(100% - 118px);
  }
  .next {
    position: absolute;
    bottom: 2px;
    right: 2px;
    z-index: 2;
    min-height: 44px;
    padding: 0 var(--space-3);
    border: 2px solid var(--shield);
    border-radius: 22px;
    background: var(--parchment);
    color: var(--ink);
    font-size: 13px;
  }
  .next.on {
    background: var(--shield);
    color: #fff;
  }
  /* DR2-16: the board is anchored to the party strip. `.stage` (the 24 px caption / readout strip,
     then the board) is placed from the bottom by `fightStack`, on the strip for the floating gauges
     and the Next round toggle (never over a tile); the spare height is above it. */
  .board-wrap {
    position: relative;
    z-index: 1;
    flex: 1;
    min-height: 0;
  }
  .stage {
    position: absolute;
    left: 0;
    right: 0;
  }
  .stage.fill {
    top: 0;
    bottom: 0;
  }
  .board-box {
    position: absolute;
    inset: 0;
  }
  /* T19a: the arena is the message line and the board area. Its spare height shows between them. */
  .arena {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
  }
  /* T19c: two lines of 12 px text. The row keeps its height whatever it holds (a hint, a warning, a
     step readout, nothing yet), so the board never moves with the message. */
  .message {
    --message-h: 40px;
    position: relative;
    z-index: 1;
    flex: none;
    height: var(--message-h);
  }
  /* T19b: in the fight the arena bleeds to the screen's edges, so the scene fills it side to side. */
  .arena.fight {
    margin: 0 calc(-1 * (var(--space-2) + var(--safe-right))) 0
      calc(-1 * (var(--space-2) + var(--safe-left)));
    padding: 0 calc(var(--space-2) + var(--safe-right)) 0 calc(var(--space-2) + var(--safe-left));
  }
</style>
