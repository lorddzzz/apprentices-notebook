<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { type Coord, type InventionLibrary, key, nameOf, type Spell } from '$engine';
  import { artUrl } from '../../art/registry';
  import SpellCard from '../common/SpellCard.svelte';
  import RuneGlyph from '../RuneGlyph.svelte';
  import {
    FLOW_COL_WIDTH,
    flowLayout,
    flowScrollTarget,
    hiddenEdges,
    selectedFlowNodes,
  } from './flowStrip';

  interface Props {
    spell: Spell;
    /** 1-based place of this spell among the page's spells; shown with the count when more than one. */
    spellNumber: number;
    spellCount: number;
    inventions?: InventionLibrary;
    /** The board socket that is selected; its step gets the ring. */
    selected: Coord | null;
    /** The text read aloud for the whole strip (the spell in words). */
    summary: string;
    /** Open the list of spells on this page. */
    onread: () => void;
  }

  let { spell, spellNumber, spellCount, inventions = {}, selected, summary, onread }: Props = $props();

  // A branch needs a second lane; the lanes then tighten so the strip stays low (the board keeps its room).
  const layout = $derived(flowLayout(spell));
  const tight = $derived(layout.rows > 1);
  const MARK = $derived(tight ? 26 : 32);
  const ROW = $derived(tight ? 42 : 50);
  const chosen = $derived(new Set(selectedFlowNodes(layout, selected)));
  const ribbon = artUrl('ui-plates/home/flow-ribbon');

  let viewport = $state<HTMLElement>();
  let edges = $state({ before: false, after: false });
  let overflowing = $state(false);
  const sync = (el: HTMLElement): void => {
    edges = hiddenEdges(el.scrollLeft, el.clientWidth, el.scrollWidth);
    overflowing = el.scrollWidth - el.clientWidth > 1;
  };
  const watch: Attachment<HTMLElement> = (el) => {
    const on = (): void => sync(el);
    const observer = new ResizeObserver(on);
    observer.observe(el);
    el.addEventListener('scroll', on, { passive: true });
    on();
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', on);
    };
  };

  // A different spell starts at its first step; a board selection brings its step into view.
  let shownSpell = '';
  let shownSelection = '';
  $effect(() => {
    const el = viewport;
    const spellKey = spell.key;
    const picked = [...chosen][0];
    void layout;
    if (!el) return;
    const selectionKey = selected ? key(selected) : '';
    if (spellKey !== shownSpell) {
      el.scrollLeft = 0;
      shownSpell = spellKey;
      shownSelection = '';
    }
    sync(el);
    if (picked === undefined || selectionKey === shownSelection) return;
    shownSelection = selectionKey;
    const node = el.querySelector<HTMLElement>(`[data-flow="${picked}"]`);
    if (!node) return;
    const box = node.getBoundingClientRect();
    const view = el.getBoundingClientRect();
    const target = flowScrollTarget(
      { left: box.left - view.left + el.scrollLeft, width: box.width },
      { scrollLeft: el.scrollLeft, width: el.clientWidth, scrollWidth: el.scrollWidth },
    );
    if (target === null) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: target, behavior: calm ? 'auto' : 'smooth' });
  });

  /** A branch connector: down from the fork's medallion, then right into this step's. */
  function branchPath(drop: number): string {
    const x = -FLOW_COL_WIDTH / 2;
    const top = MARK - drop * ROW;
    const end = FLOW_COL_WIDTH / 2 - MARK / 2 - 3;
    return `M${x} ${top + 1}V${MARK / 2 - 7}q0 7 7 7H${end - 7}M${end - 6} ${MARK / 2 - 5}l6 5-6 5`;
  }

  const label = $derived(
    `${summary}. ${spellCount > 1 ? `Spell ${spellNumber} of ${spellCount}. ` : ''}${spell.charges} charges.`,
  );
</script>

<div
  class="flow"
  class:plated={ribbon !== null}
  class:tight
  data-testid="flow-strip"
  style:--ribbon={ribbon ? `url(${ribbon})` : undefined}
  style:--mark="{MARK}px"
  style:--row="{ROW}px"
  style:--col="{FLOW_COL_WIDTH}px"
>
  <span class="plate" aria-hidden="true"></span>
  <!-- Tap opens the page's spell list; the Read button beside it is the keyboard route. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex : a scrollable strip must take focus to scroll by keyboard; Read is the keyboard route to the list -->
  <!-- biome-ignore lint/a11y/useKeyWithClickEvents: the button next to the strip is the keyboard path to the same list. -->
  <section
    class="viewport"
    class:before={edges.before}
    class:after={edges.after}
    aria-label={label}
    tabindex={overflowing ? 0 : undefined}
    bind:this={viewport}
    {@attach watch}
    onclick={onread}
  >
    <ol
      class="grid"
      style:--cols={layout.cols}
      style:--rows={layout.rows}
    >
      {#each layout.nodes as n (n.index)}
        {@const parent = n.branchFrom === null ? null : layout.nodes[n.branchFrom]}
        <li
          class="node"
          class:chosen={chosen.has(n.index)}
          data-flow={n.index}
          aria-current={chosen.has(n.index) ? 'true' : undefined}
          style:grid-column={n.col + 1}
          style:grid-row={n.row + 1}
        >
          <span class="mark">
            <RuneGlyph rune={n.rune} {inventions} size={tight ? 20 : 24} />
            <span class="order" aria-hidden="true">{n.order}</span>
          </span>
          <span class="name">{nameOf(n.rune, inventions)}</span>
          {#if n.arrowNext}
            <svg class="link" viewBox="0 0 30 16" aria-hidden="true">
              <path d="M3 9q11-2 20-1M18 3l7 5-6 5" />
            </svg>
          {/if}
          {#if parent}
            <svg class="link branch" viewBox="0 0 1 1" aria-hidden="true">
              <path d={branchPath(n.row - parent.row)} />
            </svg>
          {/if}
        </li>
      {/each}
    </ol>
  </section>
  {#if edges.after}<span class="hint" aria-hidden="true">›</span>{/if}
  <button
    type="button"
    class="meta"
    data-testid="reading"
    aria-haspopup="dialog"
    aria-label={`${summary}. Read the spells on this page.`}
    onclick={onread}
  >
    {#if spellCount > 1}
      <span class="nth" aria-hidden="true">{spellNumber}/{spellCount}</span>
    {/if}
    <span class="card" aria-hidden="true">
      <SpellCard {spell} {inventions} charges={{ left: spell.charges, max: spell.charges }} />
    </span>
  </button>
</div>

<style>
  .flow {
    position: relative;
    display: flex;
    flex: none;
    align-items: stretch;
    min-height: 62px;
    /* Room for the painted fold, lip and swallowtail; the content lane sits clear of them. */
    padding: 5px 22px 11px 17px;
    box-sizing: border-box;
    color: var(--home-ink);
    font-family: var(--font-serif);
    --paper: #eed6a6;
  }
  .plate {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(#e4c58c, #d9b97e);
    border-radius: 3px 6px 6px 3px;
    filter: drop-shadow(0 2px 2px rgba(32, 18, 10, 0.7));
  }
  .plated .plate {
    border: solid transparent;
    border-width: 4px 22px 8px 16px;
    border-image: var(--ribbon) 8 44 16 32 fill / 4px 22px 8px 16px stretch;
    border-radius: 0;
    background: none;
  }
  .viewport {
    position: relative;
    flex: 1;
    min-width: 0;
    overflow: auto hidden;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    cursor: pointer;
  }
  .viewport::-webkit-scrollbar {
    display: none;
  }
  .viewport.before {
    -webkit-mask-image: linear-gradient(to right, transparent, #000 16px);
    mask-image: linear-gradient(to right, transparent, #000 16px);
  }
  .viewport.after {
    -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 26px), transparent);
    mask-image: linear-gradient(to right, #000 calc(100% - 26px), transparent);
  }
  .viewport.before.after {
    -webkit-mask-image: linear-gradient(
      to right,
      transparent,
      #000 16px,
      #000 calc(100% - 26px),
      transparent
    );
    mask-image: linear-gradient(
      to right,
      transparent,
      #000 16px,
      #000 calc(100% - 26px),
      transparent
    );
  }
  .viewport:focus-visible {
    outline: 2px solid var(--home-ink);
    outline-offset: -2px;
  }
  /* Room at the end for the last step's branch exit and the fade. */
  .grid {
    display: grid;
    grid-template-columns: repeat(var(--cols), var(--col));
    grid-template-rows: repeat(var(--rows), var(--row));
    width: max-content;
    margin: 0;
    padding: 4px 22px 0 2px;
    list-style: none;
  }
  .node {
    position: relative;
    display: grid;
    grid-template-rows: var(--mark) auto;
    justify-items: center;
    align-content: start;
    row-gap: 1px;
    min-width: 0;
  }
  .mark {
    position: relative;
    display: grid;
    place-items: center;
    width: var(--mark);
    height: var(--mark);
    border: 1px solid #8a5a40;
    border-radius: 50%;
    background: var(--paper);
    box-sizing: border-box;
  }
  .order {
    position: absolute;
    top: -3px;
    left: -9px;
    color: #6a3b27;
    font: 700 11px/1 var(--font-serif);
    font-variant-numeric: lining-nums;
  }
  .name {
    max-width: 100%;
    overflow: hidden;
    color: var(--home-ink);
    font: 14px/1.1 var(--font-serif);
    font-variant-caps: small-caps;
    letter-spacing: 0.02em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* The selected step: the board's selection ring doubled around the medallion, a heavier label. */
  .node.chosen .mark {
    box-shadow:
      0 0 0 1.5px var(--paper),
      0 0 0 4px var(--select-ring, var(--select)),
      0 0 0 5px #6a3b27;
  }
  .node.chosen .name {
    font-weight: 800;
    text-decoration: underline;
    text-decoration-color: var(--select-ring, var(--select));
    text-decoration-thickness: 2px;
    text-underline-offset: 2px;
  }
  .link {
    position: absolute;
    top: calc(var(--mark) / 2 - 8px);
    left: calc(50% + var(--mark) / 2 + 1px);
    width: 30px;
    height: 16px;
    overflow: visible;
    pointer-events: none;
  }
  .link path {
    fill: none;
    stroke: #6a3b27;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .link.branch {
    top: 0;
    left: 0;
    width: 1px;
    height: 1px;
  }
  .hint {
    position: absolute;
    top: 50%;
    right: 86px;
    translate: 0 -55%;
    color: #6a3b27;
    font: 700 20px/1 var(--font-serif);
    pointer-events: none;
  }
  /* The count and charges ride at the right end, outside the scrolling lane. */
  .meta {
    position: relative;
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-width: 54px;
    max-width: 130px;
    margin-left: 2px;
    padding: 0 2px;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .nth {
    font: italic 13px/1 var(--font-serif);
    font-variant-numeric: lining-nums;
  }
  /* UF-6d: the shared spell card, at the strip size, in the right-hand end. */
  .card {
    display: flex;
    min-width: 0;
    max-width: 124px;
    text-align: left;
    color: var(--home-ink);
  }
  .flow.tight {
    min-height: 0;
  }
  .flow.tight .name {
    font-size: 13px;
  }
  .flow.tight .order {
    left: -8px;
    font-size: 10px;
  }
  @media (max-height: 740px) {
    .flow {
      min-height: 56px;
    }
  }
</style>
