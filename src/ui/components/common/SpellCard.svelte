<script lang="ts">
  import { describeSpell, type InventionLibrary, type Spell } from '$engine';
  import { type EffectPip, spellSummary } from '../../../app/spellSummary';
  import RuneGlyph from '../RuneGlyph.svelte';
  import Pips from './Pips.svelte';

  /**
   * UF-6b: one spell, told apart without a name. The sigil is the source rune in its ring with up
   * to three code-drawn effect pips (marks borrowed from the board: a red disc for damage, the
   * blue shield, an arrow for a push). Beside it, one computed effect line ("2 dmg · push 1 ↓").
   * `detail` adds the rune-by-rune chain as a second line (the battle picker).
   */
  interface Props {
    spell: Spell;
    charges?: { left: number; max: number };
    /** 'strip' sits in the Crossroads strip; 'row' fills a list row. */
    size?: 'strip' | 'row';
    detail?: boolean;
    inventions?: InventionLibrary;
  }

  let { spell, charges, size = 'strip', detail = false, inventions = {} }: Props = $props();

  const summary = $derived(spellSummary(spell, inventions));
  const glyphPx = $derived(size === 'row' ? 40 : 30);
  const markPx = $derived(size === 'row' ? 14 : 12);
</script>

{#snippet mark(kind: EffectPip['kind'])}
  <svg class="mark" width={markPx} height={markPx} viewBox="0 0 12 12" aria-hidden="true" data-pip={kind}>
    {#if kind === 'damage'}
      <circle cx="6" cy="6" r="5" fill="var(--overlay-danger)" stroke="var(--parchment)" stroke-width="1.4" />
      <path d="M3.6 3.6l4.8 4.8M8.4 3.6 3.6 8.4" stroke="#fff" stroke-width="1.5" stroke-linecap="round" />
    {:else if kind === 'push' || kind === 'pull'}
      <circle cx="6" cy="6" r="5" fill="var(--parchment)" stroke="var(--ink)" stroke-width="1.2" />
      <path
        d={kind === 'push' ? 'M3 6h5.6M6.6 3.6 9 6 6.6 8.4' : 'M9 6H3.4M5.4 3.6 3 6l2.4 2.4'}
        fill="none"
        stroke="var(--ink)"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    {:else if kind === 'shield'}
      <path d="M1.8 1.6h8.4v4.8c0 2.4-2 3.6-4.2 4.6-2.2-1-4.2-2.2-4.2-4.6z" fill="var(--shield)" stroke="var(--parchment)" stroke-width="1.2" stroke-linejoin="round" />
    {:else if kind === 'heal'}
      <circle cx="6" cy="6" r="5" fill="var(--role-trigger)" stroke="var(--parchment)" stroke-width="1.2" />
      <path d="M6 3.4v5.2M3.4 6h5.2" stroke="#fff" stroke-width="1.6" stroke-linecap="round" />
    {:else if kind === 'state'}
      <path d="M6 1c2.4 2.8 3.8 4.4 3.8 6.2a3.8 3.8 0 0 1-7.6 0C2.2 5.4 3.6 3.8 6 1z" fill="var(--role-kind)" stroke="var(--parchment)" stroke-width="1.2" stroke-linejoin="round" />
    {:else}
      <path d="M6 1 11 6 6 11 1 6z" fill="var(--parchment)" stroke="var(--ink-soft)" stroke-width="1.4" stroke-linejoin="round" />
    {/if}
  </svg>
{/snippet}

<span class="card {size}" data-testid="spell-card" data-spell={spell.source} data-dir={summary.dir ?? undefined}>
  <span class="sigil" style:width="{glyphPx}px" style:height="{glyphPx}px">
    <RuneGlyph rune={spell.source} dir={summary.dir ?? undefined} size={glyphPx} />
    {#if summary.pips.length}
      <span class="marks" data-testid="spell-pips">
        {#each summary.pips as p, i (i)}{@render mark(p.kind)}{/each}
      </span>
    {/if}
  </span>
  <span class="text">
    <span class="line" data-testid="spell-line">{summary.line}</span>
    {#if detail}<span class="chain" data-testid="spell-chain">{describeSpell(spell, inventions)}</span>{/if}
    {#if charges}
      <span class="charges"><Pips value={charges.left} max={charges.max} tone="charge" /></span>
    {/if}
  </span>
</span>

<style>
  .card {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--ink);
    font-family: var(--font-serif);
  }
  .sigil {
    position: relative;
    display: inline-block;
    flex: none;
  }
  /* The pips sit along the ring's lower edge so the source rune stays whole. */
  .marks {
    position: absolute;
    left: 50%;
    bottom: -5px;
    display: inline-flex;
    gap: 0;
    transform: translateX(-50%);
  }
  .mark {
    display: block;
    flex: none;
    margin-inline: -2px;
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .line {
    font-size: var(--type-sm);
    line-height: 1.2;
  }
  .row .line {
    font-size: var(--type-md);
  }
  .chain {
    font-size: var(--type-xs);
    line-height: 1.2;
    color: var(--ink-soft);
  }
  .charges {
    display: inline-flex;
  }
  .strip .charges {
    margin-top: 1px;
  }
</style>
