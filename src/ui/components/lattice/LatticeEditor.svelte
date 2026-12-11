<script lang="ts">
  import { type Snippet, tick } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { APPRENTICES, type LineId, MEMBERS, type MemberId, type RuneRef } from '$data';
  import {
    type CellKey,
    type CompiledLattice,
    type Coord,
    describeSpell,
    type GlyphId,
    type GlyphLibrary,
    glyphCost,
    hasArrow,
    type InventionLibrary,
    inkOf,
    inkUsed,
    isGlyph,
    key,
    type Lattice,
    nameOf,
    type SpellKey,
    socketAt,
  } from '$engine';
  import { detailOf, type GlyphSlot, type ShelfSlot, type ShelfTool } from '../../../app/study';
  import ApprenticeToken from '../common/ApprenticeToken.svelte';
  import Pips from '../common/Pips.svelte';
  import Sheet from '../common/Sheet.svelte';
  import RuneGlyph from '../RuneGlyph.svelte';
  import { chainHidden } from './chainScroll';
  import InkPot from './InkPot.svelte';
  import LatticeGrid from './LatticeGrid.svelte';
  import { FRAMED_EDGES, LEAF_EDGES, pageBalance } from './pageBalance';
  import { plate } from './plate';
  import RuneShelf from './RuneShelf.svelte';
  import SpellList from './SpellList.svelte';

  interface Props {
    sessionKey: string;
    lattice: Lattice;
    compiled: CompiledLattice;
    /** null = unlimited ink (Lab). */
    capacity: number | null;
    slots: ShelfSlot[];
    tool: ShelfTool;
    ontool: (tool: ShelfTool) => void;
    onsocket: (at: Coord, longPress: boolean) => void;
    member: MemberId;
    /** The bookmarks, in order: the slotted party plus the open page's owner. */
    members: readonly MemberId[];
    onmember: (member: MemberId) => void;
    /** Why a shelf slot can't be picked up. */
    onreject?: (reason: string) => void;
    /** The household's inventions (their ink and role). Default: none (Lab). */
    inventions?: InventionLibrary;
    /** The lines this household has seen, for "fine print n / m". Default: hidden (Lab). */
    witnessed?: readonly LineId[];
    /** The profile's Fair copies (Glyph sockets, ink, the shelf tab). Default: none (Lab). */
    glyphs?: GlyphLibrary;
    glyphSlots?: GlyphSlot[];
    /** Open the Glyph sheet (peek inside, rename). */
    onpeek?: (glyph: GlyphId) => void;
    /** Fair copy mode (Study only): the button shows when something is proven. */
    fair?: {
      available: boolean;
      active: boolean;
      glow: ReadonlySet<string>;
      selected: ReadonlySet<string>;
      ontoggle: () => void;
      ontap: (at: Coord) => void;
    };
    /** What the info panel shows while Fair copy mode is on. */
    fairinfo?: Snippet;
    /** Opens "Your Glyphs, ranked" (the shelf's Fair copies tab). */
    onranking?: () => void;
    /** Opens the argument picker for the Glyph on `at` (placement, or its card's "Arguments"; task U4). */
    onargs?: (at: Coord) => void;
    /** Cells of plain spells that never fired on the last trip (M15), ringed on the page. */
    deadCells?: ReadonlySet<CellKey>;
    /**
     * The Study's notebook layout: seat tabs with HP · move and a "+N" for the household sheet,
     * the ink pot and Fit floating on the page, the shelf as a drawer. Absent in the Lab.
     */
    household?: {
      /** Apprentices at home (not in a seat). */
      more: number;
      onmore: () => void;
      /** Tabs for pages opened for someone at home: dashed. */
      visiting: ReadonlySet<MemberId>;
      /** Trip seats with nobody in them: dashed "Empty" tabs that open the household sheet. Default 0. */
      empty?: number;
    };
    /**
     * A page to read and move, not to edit (the fight's pocket notebook): no shelf or drawer, no
     * Fair copy, no ink pot; socket tap, hold and keyboard activation do nothing. The page, seat
     * tabs, spell strip, pan, Fit and scale stay. Give it its own `sessionKey` so it never moves
     * the Study's view.
     */
    readonly?: boolean;
    /** The drawer is pulled up (the door hides meanwhile). */
    drawerUp?: boolean;
    /** Room under the drawer that the hidden Door leaves free: the open drawer reaches down into it. */
    reach?: number;
  }

  let {
    sessionKey,
    lattice,
    compiled,
    capacity,
    slots,
    tool,
    ontool,
    onsocket,
    member,
    members,
    onmember,
    onreject,
    inventions = {},
    witnessed,
    glyphs = {},
    glyphSlots = [],
    onpeek,
    fair,
    fairinfo,
    onranking,
    onargs,
    deadCells = new Set(),
    household,
    readonly = false,
    drawerUp = $bindable(false),
    reach = 0,
  }: Props = $props();

  /** DR2-E22: up to three bookmarks keep their names (a 375 px page gives each about 110 px). */
  const CROWDED_AT = 3;

  let focus = $state<SpellKey | null>(null);
  let inspected = $state<Coord | null>(null);
  // A shelf item held down (or an inspected rune): its headline and fine print show in the strip.
  let detail = $state<RuneRef | null>(null);
  // The full spell list and recipe live in a sheet so the board keeps the room.
  let reading = $state(false);

  // A focus on a spell that no longer exists (rune removed, member switched) falls back to the first.
  const liveFocus = $derived(
    compiled.spells.some((s) => s.key === focus) ? focus : (compiled.spells[0]?.key ?? null),
  );
  const focusedSpell = $derived(compiled.spells.find((s) => s.key === liveFocus) ?? null);
  const lean = $derived(MEMBERS[member].lean);
  const inspectedRune = $derived.by(() => {
    const p = inspected ? socketAt(lattice, inspected) : null;
    return p && !isGlyph(p) ? p.rune : null;
  });
  const inspectedGlyph = $derived.by(() => {
    const p = inspected ? socketAt(lattice, inspected) : null;
    return p && isGlyph(p) ? p : null;
  });
  const inspectedGlyphDef = $derived(inspectedGlyph ? (glyphs[inspectedGlyph.glyph] ?? null) : null);
  // The runes an open cell holds on the inspected Glyph, e.g. "Steam".
  const argNames = $derived.by(() => {
    const def = inspectedGlyphDef;
    if (!def || def.params.length === 0) return '';
    return def.params
      .map((k) => {
        const rune = inspectedGlyph?.args?.[k]?.rune ?? def.cells.find((c) => key(c.at) === k)?.rune;
        return rune ? nameOf(rune, inventions) : null;
      })
      .filter((n) => n !== null)
      .join(', ');
  });
  const held = $derived(tool.kind === 'rune' ? tool.rune : null);
  const heldGlyph = $derived(tool.kind === 'glyph' ? (glyphs[tool.glyph] ?? null) : null);
  const pending = $derived(
    held
      ? inkOf(held, inventions, lean)
      : heldGlyph
        ? glyphCost(heldGlyph, inventions, lean)
        : 0,
  );
  const fairOn = $derived(!readonly && fair?.active === true);
  const notebook = $derived(household !== undefined);
  // The pocket notebook reads the same page as the Study: round medallions, Fit and scale floating.
  const pocketPage = $derived(readonly && !notebook);
  const showFair = $derived(!readonly && fair?.available === true);
  // The grid centres on the whole page: the thicker binding edge is balanced by padding on the right.
  const balance = $derived(pageBalance(plate('page-frame') ? FRAMED_EDGES : LEAF_EDGES));

  function tap(at: Coord, longPress: boolean): void {
    if (readonly) return;
    if (fair?.active && !longPress) {
      fair.ontap(at);
      return;
    }
    detail = null;
    const placed = socketAt(lattice, at);
    // Putting down a Glyph with open cells opens the argument picker once it has landed (M25).
    const placing = !longPress && tool.kind === 'glyph' ? tool.glyph : null;
    const hasOpen = placing !== null && (glyphs[placing]?.params.length ?? 0) > 0;
    const was = placed && isGlyph(placed) ? placed.glyph : null;
    if (!longPress && tool.kind === 'none' && placed) {
      // Arrow runes turn on tap, so keep the spell list (it shows what the turn did).
      // A Glyph turns too, but stays inspected so its card can open the sheet.
      inspected = !isGlyph(placed) && hasArrow(placed.rune) ? null : at;
      const spell = compiled.spells.find((s) => s.key === key(at));
      if (spell) focus = spell.key;
    } else {
      inspected = null;
    }
    onsocket(at, longPress);
    if (hasOpen && placing !== was) void openArgsIfPlaced(at, placing);
  }

  async function openArgsIfPlaced(at: Coord, glyph: GlyphId | null): Promise<void> {
    await tick();
    const now = socketAt(lattice, at);
    if (now && isGlyph(now) && now.glyph === glyph) onargs?.(at);
  }

  function pick(next: ShelfTool): void {
    inspected = null;
    detail = null;
    if (fair?.active) fair.ontoggle();
    ontool(next);
  }

  function switchMember(id: MemberId): void {
    inspected = null;
    focus = null;
    onmember(id);
  }

  const infoRune = $derived(detail ?? held ?? inspectedRune);
  const infoDetail = $derived(infoRune ? detailOf(infoRune, witnessed ?? [], inventions) : null);
  const infoBase = $derived(infoRune ? inkOf(infoRune, inventions) : 0);
  const infoCost = $derived(infoRune ? inkOf(infoRune, inventions, lean) : 0);
  const spellIndex = $derived(compiled.spells.findIndex((s) => s.key === liveFocus));
  // A long chain scrolls inside the strip; a different spell starts at its first step again, and the
  // right edge fades only while steps remain beyond it.
  let stepsEl = $state<HTMLElement>();
  let moreSteps = $state(false);
  function syncMore(el: HTMLElement): void {
    moreSteps = chainHidden(el.scrollLeft, el.clientWidth, el.scrollWidth);
  }
  const watchSteps: Attachment<HTMLElement> = (el) => {
    const sync = (): void => syncMore(el);
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    el.addEventListener('scroll', sync, { passive: true });
    sync();
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', sync);
    };
  };
  $effect(() => {
    void liveFocus;
    if (!stepsEl) return;
    stepsEl.scrollLeft = 0;
    syncMore(stepsEl);
  });
</script>

{#snippet faircontrol()}
  <button
    type="button"
    class="fair"
    class:on={fairOn}
    aria-pressed={fairOn}
    data-testid="fair-mode"
    onclick={() => {
      inspected = null;
      fair?.ontoggle();
    }}
  >
    Fair copy
  </button>
{/snippet}

{#snippet inkpot()}
  <InkPot used={inkUsed(lattice, glyphs, inventions, lean)} {capacity} {pending} compact />
{/snippet}

<div class="editor" class:notebook class:pocketpage={pocketPage} data-testid="editor">
  <div
    class="bookmarks"
    class:notebook
    class:plated={plate('seat-tab') !== undefined}
    role="tablist"
    aria-label="Party member"
    style:--plate-seat={plate('seat-tab')}
  >
    {#each members as id (id)}
      <button
        type="button"
        role="tab"
        class="mark"
        class:on={id === member}
        class:crowded={!household && members.length > CROWDED_AT}
        class:visiting={household?.visiting.has(id)}
        style:--tint="var(--hue-{APPRENTICES[id].look.hue})"
        aria-selected={id === member}
        aria-label={household
          ? `${APPRENTICES[id].name}, ${APPRENTICES[id].hp} HP, moves ${APPRENTICES[id].move}`
          : APPRENTICES[id].name}
        data-member={id}
        onclick={() => switchMember(id)}
      >
        <ApprenticeToken def={APPRENTICES[id]} size={household ? 26 : 18} />
        {#if household}
          <span class="mtext">
            <span class="mname">{APPRENTICES[id].name}</span>
            <span class="mstats">{APPRENTICES[id].hp} · {APPRENTICES[id].move}</span>
          </span>
        {:else}
          <span class="mname">{APPRENTICES[id].name}</span>
        {/if}
      </button>
    {/each}
    {#if household}
      {#each { length: household.empty ?? 0 } as _, i (i)}
        <button
          type="button"
          class="mark empty"
          data-testid="seat-empty"
          aria-label="An empty seat: bring someone from the household"
          onclick={household.onmore}
        >
          Empty
        </button>
      {/each}
      <button
        type="button"
        class="plus"
        data-testid="household-open"
        aria-label={household.more > 0 ? `The household, ${household.more} at home` : 'The household'}
        onclick={household.onmore}
      >
        {household.more > 0 ? `+${household.more}` : '+'}
      </button>
    {:else}
      <span class="grow"></span>
      {#if !readonly}
        <InkPot used={inkUsed(lattice, glyphs, inventions, lean)} {capacity} {pending} />
      {/if}
    {/if}
  </div>

  <div
    class="page"
    class:notebook
    class:pocketpage={pocketPage}
    class:framed={plate('page-frame') !== undefined}
    style:--lattice-controls-reserve={showFair && !household ? '110px' : '0px'}
    style:--page-pad-left="{balance.left}px"
    style:--page-pad-right="{balance.right}px"
    style:--plate-frame={plate('page-frame')}
    style:--plate-paper={plate('paper-tile')}
    style:--plate-paper-size={plate('paper-tile') ? '256px 256px' : undefined}
  >
    {#if !household && showFair}
      {@render faircontrol()}
    {/if}
    <LatticeGrid
      {sessionKey}
      {lattice}
      {compiled}
      focus={liveFocus}
      {inspected}
      {inventions}
      {glyphs}
      glow={fair?.glow}
      selection={fair?.selected}
      {deadCells}
      {readonly}
      notebook={notebook || pocketPage}
      fitOnLoad={pocketPage}
      floating={household !== undefined || pocketPage}
      controls={household && showFair ? faircontrol : undefined}
      lead={household && !readonly ? inkpot : undefined}
      ontap={(at) => tap(at, false)}
      onlongpress={(at) => tap(at, true)}
    />
  </div>

  <div class="info" class:strip={notebook} data-testid="info" style:--plate-strip={plate('spell-strip')}>
    {#if tool.kind === 'erase'}
      <p class="line pad">Tap a rune to erase it. Holding a rune also lifts it.</p>
    {:else if heldGlyph}
      <p class="line pad">
        <b>{heldGlyph.name}</b> · Fair copy · {pending} ink. Tap an empty socket.
      </p>
    {:else if inspectedGlyph && inspectedGlyphDef}
      <div class="rune">
        <RuneGlyph
          rune={null}
          glyphName={inspectedGlyphDef.name}
          glyphKind={inspectedGlyphDef.kind}
          dir={inspectedGlyph.dir}
          size={36}
        />
        <div class="grow">
          <p class="line">
            <b>{inspectedGlyphDef.name}</b> · {inspectedGlyphDef.kind} Fair copy · {glyphCost(inspectedGlyphDef, inventions, lean)} ink
          </p>
          <p class="rule">
            {inspectedGlyphDef.cells.length} runes inside.
            {#if argNames}Open: {argNames}.{:else}Tap it to turn.{/if}
          </p>
        </div>
        <div class="buttons">
          {#if inspectedGlyphDef.params.length > 0}
            <button
              type="button"
              class="peek"
              data-testid="glyph-args"
              onclick={() => inspected && onargs?.(inspected)}
            >
              Arguments
            </button>
          {/if}
          <button
            type="button"
            class="peek"
            data-testid="peek"
            onclick={() => onpeek?.(inspectedGlyphDef.id)}
          >
            Look inside
          </button>
        </div>
      </div>
    {:else if infoRune && infoDetail}
      {@const arrow = hasArrow(infoRune)}
      <div class="rune" data-testid="rune-detail">
        <RuneGlyph rune={infoRune} {inventions} dir={arrow ? 'right' : undefined} size={notebook ? 30 : 36} />
        <div class="grow">
          <p class="line head">
            <span class="title">
              <b>{infoDetail.name}</b> · {infoDetail.role ?? 'rune'} ·
              {#if infoBase > infoCost}<s>{infoBase}</s>{/if}
              {infoCost} ink
            </span>
            {#if witnessed}
              <span class="fine" data-testid="fine-print">
                fine print {infoDetail.finePrint.witnessed} / {infoDetail.finePrint.total}
              </span>
            {/if}
          </p>
          <p class="rule clamp">{infoDetail.headline}{arrow ? ' Tap it to turn.' : ''}</p>
        </div>
      </div>
    {:else if focusedSpell && notebook}
      <button
        type="button"
        class="reading ribbon"
        data-testid="reading"
        aria-haspopup="dialog"
        aria-label={`${describeSpell(focusedSpell, inventions)}. Tap to read the spells on this page.`}
        onclick={() => (reading = true)}
      >
        <span class="steps" class:more={moreSteps} aria-hidden="true" bind:this={stepsEl} {@attach watchSteps}>
          {#each describeSpell(focusedSpell, inventions).split(' → ') as step, i (i)}
            {#if i > 0}<span class="arrow">→</span>{/if}
            <span class="chip">{step}</span>
          {/each}
        </span>
        {#if compiled.spells.length > 1}
          <span class="nth" aria-hidden="true">{spellIndex + 1}/{compiled.spells.length}</span>
        {/if}
        <span class="charges"><Pips value={focusedSpell.charges} max={focusedSpell.charges} tone="charge" /></span>
      </button>
    {:else if focusedSpell}
      <button
        type="button"
        class="reading"
        data-testid="reading"
        aria-haspopup="dialog"
        onclick={() => (reading = true)}
      >
        <RuneGlyph rune={focusedSpell.source} dir={focusedSpell.path[0]?.dir} size={30} />
        <span class="grow">
          <span class="summary">{describeSpell(focusedSpell)}</span>
          <span class="more">
            {#if compiled.spells.length > 1}Spell {spellIndex + 1} of {compiled.spells.length} · {/if}
            Tap to read &rsaquo;
          </span>
        </span>
        <Pips value={focusedSpell.charges} max={focusedSpell.charges} tone="charge" />
      </button>
    {:else}
      <p class="line pad soft">No spell yet. A Source rune (Bolt, Splash, Touch, Vat) starts the flow.</p>
    {/if}
  </div>

  {#if !readonly}
    {#if fairOn && fairinfo}
      <div class="fairpanel">
        {@render fairinfo()}
      </div>
    {:else}
      <RuneShelf
        {slots}
        {tool}
        onselect={pick}
        {onreject}
        glyphs={glyphSlots}
        {inventions}
        ondetail={(r) => {
          inspected = null;
          detail = r;
        }}
        erase
        {onranking}
        drawer={household !== undefined}
        bind:up={drawerUp}
        {reach}
      />
    {/if}
  {/if}

  <Sheet open={reading} title="Spells on this page" onclose={() => (reading = false)}>
    <SpellList
      spells={compiled.spells}
      focus={liveFocus}
      {member}
      onfocus={(k) => (focus = k)}
    />
  </Sheet>
</div>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    gap: 6px;
    height: 100%;
    min-height: 0;
  }
  .bookmarks {
    display: flex;
    align-items: flex-end;
    gap: var(--space-1);
    flex: none;
    min-height: var(--tap);
  }
  .bookmarks > :global(.pot) {
    flex: none;
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .mark {
    position: relative;
    display: inline-flex;
    flex: 0 1 auto;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: var(--tap);
    min-height: var(--tap);
    padding: 0 8px;
    border: 1px solid var(--line);
    border-bottom: none;
    border-radius: var(--radius) var(--radius) 0 0;
    background: transparent;
    color: var(--ink-soft);
    font-size: 15px;
    cursor: pointer;
  }
  .mname {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* With four or more bookmarks the idle ones show only their token; the open one keeps its name. */
  .mark.crowded:not(.on) .mname {
    display: none;
  }
  .bookmarks.notebook {
    gap: 3px;
  }
  .notebook .mark {
    flex: 1 1 auto;
    min-width: 0;
    justify-content: flex-start;
    padding: 0 6px;
  }
  .notebook .mark.on {
    flex-grow: 1.25;
  }
  .mtext {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.1;
    text-align: left;
  }
  .mtext .mname {
    font-size: 14px;
  }
  .mstats {
    font: 11px var(--mono);
    opacity: 0.85;
  }
  .mark.visiting:not(.on) {
    border-style: dashed;
  }
  .plus {
    flex: none;
    min-width: 44px;
    min-height: var(--tap);
    border: 1px solid var(--line);
    border-bottom: none;
    border-radius: var(--radius) var(--radius) 0 0;
    background: rgba(241, 230, 204, 0.32);
    color: var(--parchment);
    font-size: 18px;
    font-weight: 700;
    cursor: pointer;
  }
  /* The selected tab is the page's own tab: filled, taller, joined to the page below. */
  .mark.on {
    position: relative;
    z-index: 2;
    min-width: 0;
    min-height: calc(var(--tap) + 6px);
    margin-bottom: -1px;
    border-color: var(--tint);
    background: var(--tint);
    color: var(--parchment);
    font-weight: 700;
  }
  /* The board is the centrepiece: it takes every pixel the strip, shelf and door leave. */
  .page {
    position: relative;
    flex: 1;
    min-height: 160px;
    display: flex;
    flex-direction: column;
    overflow: clip;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background:
      repeating-linear-gradient(to bottom, transparent 0 27px, rgba(43, 33, 24, 0.07) 27px 28px),
      var(--parchment-dark);
  }
  .page > :global(.lattice) {
    flex: 1;
  }
  .fair {
    min-height: var(--tap);
    padding: 0 var(--space-2);
    border: 1.5px solid var(--lamp);
    border-radius: var(--radius);
    background: rgba(232, 176, 74, 0.35);
    font-size: 14px;
    cursor: pointer;
  }
  /* The Lab's Fair copy floats over the page; in the notebook it is a toolbar button, in the row. */
  .page > .fair {
    position: absolute;
    top: 0.4rem;
    right: var(--space-1);
    z-index: 1;
  }
  /* in the toolbar row: beats the row's own button look (specificity), keeps the amber tint */
  :global(.paper-controls.floating) .fair {
    /* the same box as Fit and Edit scale beside it (44px target, same type) */
    min-width: var(--tap);
    min-height: var(--tap);
    padding: 0 var(--space-2);
    border-width: 1.5px;
    font: 600 15px var(--font-serif);
    border-color: var(--lamp);
    background: rgba(232, 176, 74, 0.35);
    color: var(--home-ink);
  }
  :global(.paper-controls.floating) .fair.on {
    border-color: var(--ink);
    background: var(--lamp);
  }
  .fair.on {
    background: var(--lamp);
    border-color: var(--ink);
    font-weight: 700;
  }
  .buttons {
    flex: none;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .peek {
    flex: none;
    min-height: var(--tap);
    padding: 0 var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--parchment);
    font-size: 14px;
    cursor: pointer;
  }
  /* Two stacked buttons must fit the 64px strip, so they are shorter than a full tap target. */
  .buttons .peek {
    min-height: 30px;
    padding: 0 var(--space-2);
    font-size: 13px;
  }
  /* One compact strip under the board: what is held or inspected, else the focused spell. */
  .info {
    flex: none;
    height: 64px;
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--parchment-dark);
  }
  .rune {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    height: 100%;
    padding: 0 var(--space-2);
  }
  .line {
    margin: 0;
    font-size: 14px;
    line-height: 1.25;
  }
  .pad {
    padding: var(--space-2);
  }
  .soft {
    color: var(--ink-soft);
  }
  .head {
    display: flex;
    justify-content: space-between;
    gap: var(--space-1);
    align-items: baseline;
  }
  .title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .fine {
    flex: none;
    font: 11px var(--mono);
    color: var(--ink-soft);
  }
  .rule {
    margin: 1px 0 0;
    font-size: 12.5px;
    line-height: 1.25;
    color: var(--ink-soft);
  }
  .clamp {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  .reading {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    height: 100%;
    padding: 0 var(--space-2);
    border: none;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .reading .grow {
    display: flex;
    flex-direction: column;
  }
  .summary {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    font-size: 14px;
    line-height: 1.25;
  }
  .more {
    font-size: 12px;
    color: var(--f-source);
  }
  .fairpanel {
    flex: none;
    border: 1px solid var(--lamp);
    border-radius: var(--radius);
    background: var(--parchment-dark);
  }

  /* ── The Study's notebook (household): painted plates when shipped, CSS without ── */
  /* DR3-10: tighter seams between the page, the strip and the drawer, so the Study reads as one desk. */
  .editor.notebook {
    position: relative;
    gap: 4px;
    font-family: var(--font-serif);
  }
  /* Tabs get room for two lines and, with the painted plate, for its torn lower edge. */
  .editor.notebook {
    --tab-height: 54px;
  }
  /* DR3-2/3: with the painted plate the tab is the plate alone (no flat paper under its torn top
     and bottom), a little taller, the two lines centred on the paint and the seat's bar kept in
     its own band under them. */
  .editor.notebook:has(.bookmarks.plated) {
    --tab-height: 58px;
  }
  .bookmarks.notebook {
    align-items: stretch;
    min-height: var(--tab-height);
  }
  .bookmarks.notebook.plated {
    --tab-lip: 14px;
  }
  .bookmarks.notebook.plated .mark,
  .bookmarks.notebook.plated .plus {
    padding-top: 8px;
    background-color: transparent;
  }
  .bookmarks.notebook.plated .mark.on {
    background-color: transparent;
  }
  .editor.notebook .mark {
    border: 1.5px solid #b9a679;
    border-radius: 10px;
    border-image-source: var(--plate-seat, none);
    border-image-slice: 24 fill;
    border-image-width: 12px;
    background: var(--home-paper-dark);
    color: var(--home-ink);
    font-family: var(--font-serif);
    margin-bottom: 0;
    min-height: var(--tab-height);
    padding-bottom: var(--tab-lip, 0px);
  }
  .editor.notebook .mark.on {
    min-height: var(--tab-height);
    border-color: var(--select);
    border-width: 2px;
    background: var(--home-paper);
    color: var(--home-ink);
    box-shadow: 0 0 10px rgba(232, 176, 74, 0.75);
  }
  /* DR2-E5: the seat's colour is a bar just above the plate's torn lower edge, never under it. */
  .editor.notebook .mark.on::after {
    content: '';
    position: absolute;
    right: 10px;
    bottom: calc(var(--tab-lip, 0px) - 5px);
    left: 10px;
    height: 3px;
    border-radius: 2px;
    background: var(--tint);
    pointer-events: none;
  }
  .editor.notebook .mark.visiting:not(.on),
  .editor.notebook .mark.empty {
    border-style: dashed;
    border-image: none;
    background: rgba(241, 230, 204, 0.55);
  }
  .editor.notebook .mark.empty {
    flex: 1 1 0;
    min-width: 0;
    font: italic 16px var(--font-serif);
    color: var(--home-ink-soft);
  }
  .editor.notebook .mtext {
    gap: 2px;
  }
  .editor.notebook .mtext .mname {
    font-size: 16px;
    line-height: 1.05;
  }
  .editor.notebook .mstats {
    font: 13px/1.1 var(--font-serif);
    font-variant-numeric: lining-nums;
    color: var(--home-ink-soft);
    opacity: 1;
  }
  .editor.notebook .plus {
    border: 1.5px solid #b9a679;
    border-radius: 10px;
    border-image-source: var(--plate-seat, none);
    border-image-slice: 24 fill;
    border-image-width: 12px;
    background: var(--home-paper-dark);
    color: var(--home-ink);
    font: 600 20px var(--font-serif);
    font-variant-numeric: lining-nums;
    min-width: var(--tap);
    min-height: var(--tab-height);
    padding-bottom: var(--tab-lip, 0px);
  }
  /* The page: a leaf with a binding edge on the left, its own frame when UA's plate ships. */
  .editor.notebook .page.notebook {
    border: 2px solid var(--wood-deep);
    border-left: 10px solid var(--wood-deep);
    border-radius: 6px 12px 12px 6px;
    background-color: var(--home-paper-dark);
    background-image: var(--plate-paper, radial-gradient(ellipse at 50% 35%, #f6ecd2 0%, #ecdcb6 70%, #dfcb9d 100%));
    background-size: var(--plate-paper-size, 100% 100%);
    /* the paper tiles over the whole leaf, so no cell sits on a bare strip beside it */
    background-repeat: repeat;
    background-position: 0 0;
    box-shadow: inset 0 0 18px rgba(90, 60, 30, 0.3), 0 2px 4px rgba(0, 0, 0, 0.4);
    padding-inline: var(--page-pad-left, 0px) var(--page-pad-right, 0px);
  }
  .editor.notebook .page.notebook.framed {
    border: 12px solid transparent;
    border-left-width: 18px;
    /* DR3-14: the art's last 19 of 64 bottom rows are empty, so the leather edge sat 3.5 px above
       the box with paper showing under it; the outset puts that empty band below the box. */
    border-image: var(--plate-frame) 64 64 64 96 fill / 12px 12px 12px 18px / 0 0 3.5px 0 stretch;
    box-shadow: none;
    overflow-clip-margin: 18px;
  }
  /* The frame art's bookmark ribbon is stretched down its left edge as a stray purple strip (and
     its tab sits in the corner): the leaf's binding is painted over the whole edge, corner to corner. */
  .editor.notebook .page.notebook.framed::before {
    content: '';
    position: absolute;
    top: -12px;
    bottom: -12px;
    left: -18px;
    width: 18px;
    z-index: 3;
    border-radius: 6px 0 0 6px;
    background: var(--plate-paper) 18px 12px / 256px 256px repeat;
    box-shadow: inset 1.5px 0 0 rgba(120, 88, 48, 0.55);
    pointer-events: none;
  }
  .editor.notebook .info.strip {
    display: flex;
    align-items: center;
    height: 48px;
    border: 0;
    border-radius: 10px;
    background: var(--plate-strip, linear-gradient(#5a3d6b, #45305a));
    background-size: 100% 100%;
    /* DR1-C1: the plate is a light banner now, so its text is ink, not paper. */
    color: var(--home-ink);
    box-shadow: inset 0 0 0 1.5px rgba(41, 35, 46, 0.18);
    transform: none;
  }
  .strip .soft,
  .strip .rule,
  .strip .fine {
    color: color-mix(in srgb, var(--home-ink) 86%, transparent);
  }
  .strip .fine {
    font: italic 12px var(--font-serif);
  }
  .strip .line,
  .strip .rule {
    font-family: var(--font-serif);
  }
  .strip .rune {
    gap: var(--space-2);
  }
  .strip .clamp {
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }
  .strip .peek {
    border-color: rgba(41, 35, 46, 0.45);
    background: rgba(241, 230, 204, 0.92);
    color: var(--home-ink);
  }
  .ribbon {
    color: var(--home-ink);
    font-family: var(--font-serif);
  }
  /* DR2-E4: the chain scrolls sideways inside the plate, so a chip's text is never cut and the
     charge pips and "1/2" always stay inside it. The last 16px fade; the padding keeps a short
     chain clear of the fade. */
  .steps {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 6px;
    min-width: 0;
    padding-right: 2px;
    overflow: auto hidden;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }
  .steps.more {
    -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent);
    mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent);
  }
  .steps::-webkit-scrollbar {
    display: none;
  }
  .chip {
    flex: none;
    padding: 2px 10px;
    border: 1px solid #b9a679;
    border-radius: 6px;
    background: var(--home-paper);
    color: var(--home-ink);
    font: 17px/1.15 var(--font-serif);
    white-space: nowrap;
  }
  .charges {
    display: flex;
    flex: none;
    align-items: center;
  }
  .arrow {
    flex: none;
    font-size: 18px;
    color: var(--home-ink);
  }
  .nth {
    flex: none;
    font: italic 13px var(--font-serif);
    font-variant-numeric: lining-nums;
    opacity: 0.85;
  }
  .editor.notebook .fairpanel {
    border-radius: 10px;
  }

  /* The pocket notebook's page: the Study's leaf look without its plates; tabs of one height. */
  .editor.pocketpage .mark.on {
    min-height: var(--tap);
    margin-bottom: 0;
  }
  .page.pocketpage {
    border: 2px solid var(--line);
    background: radial-gradient(ellipse at 50% 35%, #f6ecd2 0%, #ecdcb6 70%, #dfcb9d 100%);
  }

  /* Short phones (UH-D2): gaps 8 → 4, the strip is one line. The seat tabs never compress. */
  @media (max-height: 740px) {
    .editor.notebook {
      gap: 3px;
    }
    .editor.notebook .info.strip {
      height: 44px;
    }
    .strip .rule,
    .strip .fine,
    .strip .rune :global(svg) {
      display: none;
    }
    .strip .pad {
      padding: 0 var(--space-2);
    }
    .strip .chip {
      padding: 0 8px;
      font-size: 15px;
    }
    .strip .buttons {
      flex-direction: row;
    }
    .strip .buttons .peek {
      min-height: 26px;
    }
  }
</style>


