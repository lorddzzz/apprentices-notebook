<script lang="ts">
  import type { Profile } from '$engine';
  import { BLANK_PAGE_LINE, underSeam } from '../../../app/city';
  import { DEPTH_WORDS } from '../../../app/drawing';

  interface Props {
    profile: Profile;
    /** Opens Set out for the drawn page in this slot. */
    onopen: (slot: 0 | 1 | 2) => void;
  }

  let { profile, onopen }: Props = $props();
  const under = $derived(underSeam(profile));
</script>

<!--
  The row after the stair (EN-7, DK-E5): up to three drawn pages in slot order, each a node that opens
  Set out for that page; after the handover with nothing drawn, a blank page and its line.
-->
{#if under.pages.length > 0 || under.blank}
  <div class="pages" data-testid="under-pages">
    <span class="stem"></span>
    <svg class="leaf" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l5 5v13H6zM14 3v5h5" /></svg>
    {#each under.pages as page (page.slot)}
      <button type="button" class="page" onclick={() => onopen(page.slot)} data-testid="page-{page.slot}" data-band={page.band}>
        <span class="name">{page.name}</span>
        <span class="sub">{DEPTH_WORDS[page.band]} · {page.line}</span>
      </button>
    {/each}
    {#if under.blank}
      <p class="blank" data-testid="blank-page">{BLANK_PAGE_LINE}</p>
    {/if}
  </div>
{/if}

<style>
  .pages {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    margin-top: 2px;
    color: var(--ink-soft);
  }
  .stem {
    width: 0;
    height: 12px;
    border-left: 2px dashed var(--ink-faint);
  }
  .leaf {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linejoin: round;
  }
  .page {
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
    width: 220px;
    min-height: 44px;
    margin: 0;
    padding: 2px 4px;
    color: var(--ink);
    background: none;
    border: 0;
    border-bottom: 2px solid var(--ink);
    cursor: pointer;
  }
  .name {
    font-family: var(--font-hand-small);
    font-style: italic;
    font-size: 17px;
    line-height: 20px;
  }
  .sub {
    font-family: Georgia, serif;
    font-size: 11px;
    line-height: 14px;
    color: var(--ink-soft);
    text-align: center;
  }
  .blank {
    margin: 0;
    padding: 8px 12px;
    width: 170px;
    box-sizing: border-box;
    font-family: var(--font-hand-small);
    font-size: 15px;
    font-style: italic;
    text-align: center;
    border: 1.5px dashed var(--ink-faint);
    border-radius: var(--radius);
  }
</style>
