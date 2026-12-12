<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import {
    APPRENTICE_IDS,
    APPRENTICES,
    DISTRICT_IDS,
    DISTRICTS,
    MEMBERS,
    METHOD_IDS,
    METHODS,
    type MemberId,
    RUNE_IDS,
    RUNES,
    SOLVENT_IDS,
    SOLVENTS,
    START_KNOWN,
    TUNING,
  } from '$data';
  import {
    type Coord,
    compileLattice,
    type Dir,
    type Lattice,
    parseBoard,
  } from '$engine';
  import { fallbackLattices } from '../../app/lab';
  import { EMPTY_OVERLAY } from '../../app/overlay';
  import { buildSteps } from '../../app/playback';
  import { Playback } from '../../app/playback.svelte';
  import { go, router } from '../../app/router.svelte';
  import { href } from '../../app/routes';
  import { editSocket, NO_TOOL, type ShelfTool, shelfSlots } from '../../app/study';
  import { toast } from '../../app/toasts.svelte';
  import { type BoardView, viewOfSpec } from '../../app/view';
  import BeatCard from '../components/battle/BeatCard.svelte';
  import TrickBanner from '../components/battle/TrickBanner.svelte';
  import BattleBoard from '../components/board/BattleBoard.svelte';
  import { boardViewBox } from '../components/board/geometry';
  import { cellLabel } from '../components/board/label';
  import ActionButton from '../components/common/ActionButton.svelte';
  import AppHeader from '../components/common/AppHeader.svelte';
  import ApprenticeToken from '../components/common/ApprenticeToken.svelte';
  import Button from '../components/common/Button.svelte';
  import Pips from '../components/common/Pips.svelte';
  import Sheet from '../components/common/Sheet.svelte';
  import DrawingEditor from '../components/drawing/DrawingEditor.svelte';
  import ArtPage from '../components/gallery/ArtPage.svelte';
  import GreyToggle from '../components/gallery/GreyToggle.svelte';
  import TokensPage from '../components/gallery/TokensPage.svelte';
  import LatticeEditor from '../components/lattice/LatticeEditor.svelte';
  import RuneGlyph from '../components/RuneGlyph.svelte';
  import SolventIcon from '../components/SolventIcon.svelte';
  import { crestFor } from '../districts';
  import HallSheet from '../districts/cartographers/HallSheet.svelte';
  import ToneSheet from '../districts/foundry/ToneSheet.svelte';
  import { METHOD_ART } from '../runeArt';
  import { districtReviewRows, extraReviewRows } from './galleryDistricts';
  import {
    drawingFixtures,
    type FixtureIndexRow,
    FX_DEMOS,
    type FxDemo,
    fixtureIndex,
    GLYPH_SAMPLES,
    ROOM_SAMPLES,
    roomOverlay,
    roomView,
    SHOWCASE_OVERLAY,
    showcaseView,
  } from './galleryFixtures';
  import { TRICK_SAMPLES, type TrickSample, trickScene } from './galleryTricks';

  const DIR_LIST: Dir[] = ['up', 'right', 'down', 'left'];
  const part = $derived(router.params.get('part') ?? 'glyphs');

  let sheetOpen = $state(false);

  const PARTS = ['glyphs', 'board', 'rooms', 'fx', 'tricks', 'popups', 'lattice', 'foundry', 'hall', 'drawing', 'tokens', 'crests', 'art', 'districts', 'index'] as const;
  type BeatSample = NonNullable<ComponentProps<typeof BeatCard>['beat']>;
  const BEAT_SAMPLES: { id: string; label: string; beat: BeatSample }[] = [
    { id: 'burst', label: 'Burst', beat: { kind: 'burst', name: 'Ink burst', first: false } },
    { id: 'compound', label: 'Compound', beat: { kind: 'compound', name: 'Scalding Steam', first: false } },
    { id: 'first-burst', label: 'First burst', beat: { kind: 'burst', name: 'Tidal Surge of the Lower Seam', first: true } },
    { id: 'first-compound', label: 'First compound', beat: { kind: 'compound', name: 'Oil Slick', first: true } },
    { id: 'first', label: 'First time', beat: { kind: 'first', name: 'A new glyph', first: true } },
  ];
  let beatSample = $state<BeatSample | null>(BEAT_SAMPLES[0]?.beat ?? null);
  const districtRows = districtReviewRows();
  const extraRows = extraReviewRows();
  let fixtureRows = $state.raw<FixtureIndexRow[]>([]);
  $effect(() => {
    if (part === 'index') void fixtureIndex().then((rows) => (fixtureRows = rows));
  });
  const grey = $derived(router.params.get('grey') === '1');
  const partHref = (p: string): string =>
    href('gallery', grey ? { part: p, grey: '1' } : { part: p });

  // board part
  const showcase = showcaseView();
  let tapped = $state('Tap a cell');
  const aspect = (v: BoardView): string => {
    const [, , w, h] = boardViewBox(v.width, v.height).split(' ');
    return `${w} / ${h}`;
  };

  // rooms part: the two ends of the room format, each with its party on a seeded draw of start points
  const rooms = ROOM_SAMPLES.map((r) => ({
    ...r,
    view: roomView(r.layout, r.lineup),
    overlay: roomOverlay(r.layout),
  }));

  // lattice part: fully interactive, per-member lattices over the first evening's knowledge.
  // Three bookmarks (the pair and the first recruit) show the crowded tab row.
  const bookmarks = APPRENTICE_IDS.slice(0, 3);
  let lattices = $state.raw<Record<MemberId, Lattice>>(fallbackLattices());
  let member = $state<MemberId>(APPRENTICE_IDS[0] ?? 'draughtsman');
  let tool = $state.raw<ShelfTool>(NO_TOOL);

  const lattice = $derived(lattices[member]);
  const compiled = $derived(compileLattice(lattice, {}, {}, MEMBERS[member].lean));
  const slots = $derived(shelfSlots(START_KNOWN, lattice, TUNING.startInk, {}, {}, member));

  function editAt(at: Coord, longPress: boolean): void {
    const result = editSocket({ lattice, capacity: TUNING.startInk, member }, at, tool, longPress);
    lattices = { ...lattices, [member]: result.lattice };
    tool = result.tool;
    if (result.message) toast(result.message);
  }

  // tricks part (RV-13): the five fixture tricks through the generic trick telegraph
  let trickSample = $state.raw<TrickSample>(
    TRICK_SAMPLES.find((t) => t.id === router.params.get('trick')) ?? (TRICK_SAMPLES[0] as TrickSample),
  );
  const trickView = $derived(trickScene(trickSample));

  // fx part: the oil chain and a few more playable chains (slide and crush, storm, jar, drop)
  const FIRST_DEMO = FX_DEMOS[0] as FxDemo;
  const startOf = (d: FxDemo): BoardView => {
    const v = viewOfSpec(parseBoard(d.board));
    d.prepare?.(v);
    return v;
  };
  let demo = $state.raw<FxDemo>(FIRST_DEMO);
  let chainStart = $state.raw<BoardView>(startOf(FIRST_DEMO));
  const chainEnd = $derived(buildSteps(chainStart, demo.events).at(-1)?.view ?? chainStart);
  const playback = new Playback();
  let resting = $state.raw<BoardView>(startOf(FIRST_DEMO));
  let runId = $state(0);
  let lastLine = $state('Ready');

  const chainView = $derived(playback.current?.view ?? resting);
  const chainFx = $derived(playback.current?.fx ?? []);
  const chainKey = $derived(runId * 1000 + playback.index);
  const chainLine = $derived(playback.current?.line ?? lastLine);

  function pickDemo(d: FxDemo): void {
    playback.skip();
    demo = d;
    chainStart = startOf(d);
    resting = chainStart;
    runId += 1;
    lastLine = 'Ready';
  }

  function playChain(): void {
    resting = chainStart;
    runId += 1;
    lastLine = 'Ready';
    void playback.play(chainStart, demo.events).then(() => {
      resting = chainEnd;
      lastLine = 'Done. Tap Play to replay.';
    });
  }

  function resetChain(): void {
    playback.skip();
    resting = chainStart;
    lastLine = 'Ready';
  }

  function tapChain(at: Coord): void {
    if (playback.playing) {
      playback.skip();
      return;
    }
    lastLine = cellLabel(resting, at);
  }
</script>

<section data-testid="gallery" data-world="system">
  <AppHeader variant="system" title="Gallery" back={{ label: 'Lab', to: 'lab' }}>
    {#snippet right()}<GreyToggle />{/snippet}
  </AppHeader>
  <nav aria-label="Gallery parts">
    {#each PARTS as p (p)}
      <a href={partHref(p)} aria-current={part === p ? 'page' : undefined}><span class="chip">{p}</span></a>
    {/each}
  </nav>
  <div class="body" class:fill={part === 'lattice'}>
  {#if part === 'glyphs'}
    <h2>Runes ({RUNE_IDS.length})</h2>
    <ul class="runes" data-testid="glyphs">
      {#each RUNE_IDS as id (id)}
        <li>
          <RuneGlyph rune={id} dir={RUNES[id].arrow ? 'right' : undefined} size={56} />
          <span class="name">{RUNES[id].name}</span>
          <span class="family">{RUNES[id].role}</span>
        </li>
      {/each}
      <li>
        <RuneGlyph rune={null} size={56} />
        <span class="name">???</span>
        <span class="family">unknown</span>
      </li>
    </ul>

    <h2>Methods ({METHOD_IDS.length})</h2>
    <ul class="runes" data-testid="methods">
      {#each METHOD_IDS as id (id)}
        <li>
          <svg width="56" height="56" viewBox="0 0 24 24" role="img" aria-label={METHODS[id].name}>
            <path
              d={METHOD_ART[id]}
              fill="none"
              stroke="var(--ink)"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span class="name">{METHODS[id].name}</span>
          <span class="family">{METHODS[id].makes}</span>
        </li>
      {/each}
    </ul>

    <h2>Solvents ({SOLVENT_IDS.length})</h2>
    <div class="row" data-testid="solvents">
      {#each SOLVENT_IDS as s (s)}
        <div class="solvent">
          <SolventIcon solvent={s} size={40} />
          <span class="name">{SOLVENTS[s].name}</span>
        </div>
      {/each}
    </div>

    <h2>Glyph sockets</h2>
    <div class="row" data-testid="glyph-sockets">
      {#each GLYPH_SAMPLES as g (g.name)}
        <div class="solvent">
          <RuneGlyph rune={null} glyphName={g.name} glyphKind={g.kind} dir="right" size={56} />
          <span class="name">{g.name}</span>
          <span class="family">{g.kind}</span>
        </div>
      {/each}
    </div>

    <h2>Arrow runes, four ways</h2>
    {#each ['bolt', 'touch', 'bend'] as const as id (id)}
      <div class="row">
        <span class="label">{RUNES[id].name}</span>
        {#each DIR_LIST as d (d)}
          <RuneGlyph rune={id} dir={d} size={48} />
        {/each}
      </div>
    {/each}

    <h2>States</h2>
    <div class="row">
      <RuneGlyph rune="ink" size={48} />
      <RuneGlyph rune="ink" size={48} selected />
      <RuneGlyph rune="ink" size={48} dim />
    </div>

    <h2>Parts</h2>
    <div class="row">
      <Pips value={3} max={6} />
      <Pips value={2} max={3} tone="charge" />
      <Pips value={7} max={12} />
      <Button label="Toast" variant="quiet" onclick={() => toast('A small toast')} />
      <Button label="Sheet" onclick={() => (sheetOpen = true)} />
    </div>
  {:else if part === 'board'}
    <p class="readout" data-testid="readout">{tapped}</p>
    <div class="boardbox" style:aspect-ratio={aspect(showcase)}>
      <BattleBoard
        view={showcase}
        overlay={SHOWCASE_OVERLAY}
        ontap={(at) => (tapped = cellLabel(showcase, at))}
      />
    </div>
  {:else if part === 'rooms'}
    <h2>Apprentices ({APPRENTICE_IDS.length})</h2>
    <ul class="runes" data-testid="apprentices">
      {#each APPRENTICE_IDS as id (id)}
        <li>
          <ApprenticeToken def={APPRENTICES[id]} size={56} label />
          <span class="name">{APPRENTICES[id].name}</span>
          <span class="family">{APPRENTICES[id].token} · {APPRENTICES[id].look.shape}</span>
        </li>
      {/each}
    </ul>
    {#each rooms as r (r.id)}
      <h2>{r.title}</h2>
      <div class="boardbox" style:aspect-ratio={aspect(r.view)} data-testid={r.id}>
        <BattleBoard view={r.view} overlay={r.overlay} ontap={() => {}} />
      </div>
    {/each}
  {:else if part === 'fx'}
    <div class="row">
      {#each FX_DEMOS as d (d.id)}
        <Button
          label={d.label}
          variant={d.id === demo.id ? 'primary' : 'quiet'}
          onclick={() => pickDemo(d)}
          testid={`demo-${d.id}`}
        />
      {/each}
    </div>
    <div class="row">
      <Button label={`Play ${demo.label.toLowerCase()}`} onclick={playChain} testid="play-chain" />
      <Button label="Reset" variant="quiet" onclick={resetChain} />
    </div>
    <p class="readout" data-testid="caption">{chainLine}</p>
    <div class="boardbox" style:aspect-ratio={aspect(chainStart)}>
      <BattleBoard
        view={chainView}
        overlay={EMPTY_OVERLAY}
        fx={chainFx}
        fxKey={chainKey}
        minimal
        ontap={tapChain}
      />
    </div>
  {:else if part === 'tricks'}
    <div class="row">
      {#each TRICK_SAMPLES as t (t.id)}
        <Button
          label={t.label}
          variant={t.id === trickSample.id ? 'primary' : 'quiet'}
          onclick={() => (trickSample = t)}
          testid={`trick-${t.id}`}
        />
      {/each}
    </div>
    <TrickBanner tricks={trickView.draws} />
    <div class="boardbox" style:aspect-ratio={aspect(trickView.view)} data-testid="trick-board">
      <BattleBoard view={trickView.view} overlay={trickView.overlay} ontap={() => {}} />
    </div>
  {:else if part === 'popups'}
    <div class="row">
      {#each BEAT_SAMPLES as b (b.id)}
        <Button
          label={b.label}
          variant={b.beat === beatSample ? 'primary' : 'quiet'}
          onclick={() => (beatSample = b.beat)}
          testid={`beat-${b.id}`}
        />
      {/each}
    </div>
    <div class="row">
      <Button label="Toast" variant="quiet" onclick={() => toast('A small toast')} testid="toast-info" />
      <Button label="Warn toast" variant="quiet" onclick={() => toast('Aim away from the caster', 'warn')} testid="toast-warn" />
      <Button
        label="Long toast"
        variant="quiet"
        onclick={() => toast('This fight could not be resumed, so the party came home.', 'warn')}
        testid="toast-long"
      />
    </div>
    <div class="beatstage" data-testid="beat-stage">
      <div class="boardbox" style:aspect-ratio={aspect(showcase)}>
        <BattleBoard view={showcase} overlay={SHOWCASE_OVERLAY} ontap={() => {}} />
      </div>
      <BeatCard beat={beatSample} onspeedup={() => {}} onskip={() => {}} />
    </div>
  {:else if part === 'lattice'}
    <LatticeEditor
      sessionKey={`gallery:${part}:${member}`}
      {lattice}
      {compiled}
      capacity={TUNING.startInk}
      {slots}
      {tool}
      ontool={(t) => (tool = t)}
      onsocket={editAt}
      members={bookmarks}
      {member}
      onmember={(m) => {
        member = m;
        tool = NO_TOOL;
      }}
      onreject={(reason) => toast(reason)}
    />
  {:else if part === 'foundry'}
    <ToneSheet />
  {:else if part === 'hall'}
    <HallSheet />
  {:else if part === 'drawing'}
    {#each drawingFixtures().filter((_, i) => router.params.get('fx') === null || router.params.get('fx') === String(i)) as fx (fx.title)}
      <h2 data-testid="drawing-fixture">{fx.title}</h2>
      <DrawingEditor
        view={fx.view}
        slot={fx.slot}
        focusName={fx.focusName}
        onslot={() => {}}
        onpick={() => {}}
        onname={() => {}}
        onlength={() => {}}
        onsave={() => {}}
        onclear={() => {}}
      />
    {/each}
  {:else if part === 'tokens'}
    <TokensPage />
  {:else if part === 'crests'}
    <div class="crests" data-testid="gallery-crests">
      {#each DISTRICT_IDS as id (id)}
        <div class="crest-row" data-testid="crest-{id}">
          <span class="crest-name">{DISTRICTS[id].name}</span>
          <span class="crest-box s24">{@render crestFor(id, 24)()}</span>
          <span class="crest-box s96">{@render crestFor(id, 96)()}</span>
        </div>
      {/each}
    </div>
  {:else if part === 'art'}
    <ArtPage />
  {:else if part === 'districts'}
    <h2>Districts ({districtRows.length})</h2>
    <ul class="grid" data-testid="gallery-districts">
      {#each districtRows as r (r.id)}
        <li class="cell">
          <span class="cell-title">{r.title}</span>
          <a class="tap" href={r.href}>Colour</a>
          <a class="tap" href={r.hrefGrey}>Greyscale</a>
          <a class="tap" href={r.hrefZeroArt}>Zero art</a>
        </li>
      {/each}
    </ul>
    <h2>Extra boards ({extraRows.length})</h2>
    <ul class="grid" data-testid="gallery-extras">
      {#each extraRows as r (r.title)}
        <li class="cell">
          <span class="cell-title">{r.title}</span>
          <a class="tap" href={r.href}>Colour</a>
          <a class="tap" href={r.hrefGrey}>Greyscale</a>
          <a class="tap" href={r.hrefZeroArt}>Zero art</a>
        </li>
      {/each}
    </ul>
  {:else if part === 'index'}
    <h2>Fixtures ({fixtureRows.length})</h2>
    {#if fixtureRows.length === 0}
      <p>The fixtures are in dev builds only.</p>
    {/if}
    <ul class="grid" data-testid="gallery-index">
      {#each fixtureRows as f (f.id)}
        <li class="cell">
          <a class="tap" href={f.href} title={f.note}>{f.id}</a>
        </li>
      {/each}
    </ul>
  {:else}
    <p>No gallery part "{part}" yet.</p>
  {/if}
  </div>

  <footer>
    <ActionButton kind="primary" label="Open the Lab" onclick={() => go('lab')} testid="open-lab" />
  </footer>
  <Sheet open={sheetOpen} title="A sheet" onclose={() => (sheetOpen = false)}>
    <p>Bottom sheets hold menus and the copy fallback.</p>
    <Button variant="danger" label="Close it" onclick={() => (sheetOpen = false)} />
  </Sheet>
</section>

<style>
  .crests {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .crest-row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .crest-name {
    flex: 1;
    min-width: 0;
  }
  .crest-box {
    display: grid;
    place-items: center;
    flex: none;
  }
  .s24 {
    width: 24px;
    height: 24px;
  }
  .s96 {
    width: 96px;
    height: 96px;
  }
  section {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 0 var(--space-3);
    background: var(--world-bg);
    color: var(--world-fg);
  }
  nav {
    flex: none;
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding-bottom: var(--space-4);
  }
  .body.fill {
    overflow: hidden;
    padding-bottom: calc(var(--space-3) + 8px);
  }
  nav {
    display: flex;
    gap: var(--space-1);
    overflow-x: auto;
  }
  /* the chip is 40 px tall; the link around it is the 44 px hit box */
  nav a {
    display: inline-flex;
    align-items: center;
    flex: none;
    min-height: 44px;
    text-decoration: none;
    text-transform: capitalize;
    color: inherit;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    height: 40px;
    padding: 0 var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }
  nav a[aria-current='page'] .chip {
    background: var(--ink);
    color: var(--parchment);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .cell {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
    min-width: 0;
    padding: var(--space-1);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    font-size: 12px;
    overflow-wrap: anywhere;
  }
  .cell-title {
    padding: var(--space-1) 0;
  }
  .cell .tap {
    display: flex;
    align-items: center;
    min-height: 44px;
  }
  footer {
    flex: none;
    display: flex;
    padding: var(--space-2) 0;
  }
  footer :global(.action) {
    flex: 1;
  }
  .readout {
    margin: var(--space-2) 0;
    min-height: 36px;
    font-size: 14px;
  }
  .boardbox {
    margin: 0;
  }
  .beatstage {
    position: relative;
  }
  h2 {
    margin: var(--space-3) 0 var(--space-2);
    font-size: 14px;
    font-weight: normal;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ink-soft);
  }
  .runes {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-3) var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .name {
    font-size: 14px;
  }
  .family {
    font-size: 11px;
    color: var(--ink-soft);
    text-transform: uppercase;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    margin-bottom: var(--space-2);
  }
  .solvent {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .label {
    width: 48px;
    font-size: 14px;
  }
</style>
