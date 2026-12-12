<script lang="ts">
  import { DISTRICTS } from '$data';
  import { compiledFor, pageOf } from '$engine';
  import { tripHighlights } from '../../app/flow';
  import { homecomingLines } from '../../app/homecoming';
  import { game } from '../../app/instance';
  import { joinedHighlights } from '../../app/recruitNotes';
  import {
    answeredHighlights,
    deadCellNotes,
    heardHighlights,
    placeInText,
    termsLine,
    tierUpLine,
  } from '../../app/tripviews';
  import Button from '../components/common/Button.svelte';
  import Page from '../components/common/paper/Page.svelte';
  import PortraitChip from '../components/common/paper/PortraitChip.svelte';
  import SectionHeading from '../components/common/paper/SectionHeading.svelte';
  import HomecomingFirsts from '../components/home/HomecomingFirsts.svelte';
  import HomecomingScene from '../components/home/HomecomingScene.svelte';

  const recap = $derived(game.save.lastTrip);
  const highlights = $derived(
    recap
      ? [
          ...tripHighlights(recap, game.profile),
          ...joinedHighlights(game.joined),
          ...heardHighlights(recap),
          ...answeredHighlights(recap),
        ]
      : [],
  );
  const lines = $derived(recap ? homecomingLines(recap, highlights) : null);
  const spells = $derived(recap?.stats.spells ?? []);
  const terms = $derived(recap ? termsLine(recap) : null);
  const tierUps = $derived(recap?.stats.elegance ?? []);
  // Dead-cell notes show only while each spell is still wired as it was fought (M15).
  const notes = $derived(
    spells.map((s) =>
      deadCellNotes(s, compiledFor(game.profile, s.member).spells, pageOf(game.profile, s.member)),
    ),
  );
</script>

{#if recap && lines}
  <section class="page" data-world="home" data-testid="trip-page">
    <HomecomingScene district={recap.district} />
    <header>
      <h1>
        {recap.outcome === 'returned'
          ? recap.district === 'seam'
            ? 'Home from the Seam.'
            : `Home from ${placeInText(DISTRICTS[recap.district].name)}.`
          : 'The trip, as it went.'}
      </h1>
      <p>
        Deepest: {recap.place} · {recap.stats.fights}
        {recap.stats.fights === 1 ? 'fight' : 'fights'} fought
      </p>
      {#if terms}
        <p class="terms" data-testid="terms">{terms}</p>
      {/if}
    </header>

    <div class="mid">
      <HomecomingFirsts lines={lines.firsts} />
      {#if tierUps.length}
        <ul class="highlights" data-testid="tier-ups">
          {#each tierUps as up (`${up.glyph}|${up.version}|${up.metric}|${up.tier}`)}
            <li class="note tier">
              <h2 class="label">A Glyph proved itself</h2>
              <p>{tierUpLine(up)}</p>
            </li>
          {/each}
        </ul>
      {/if}
      {#if lines.notes.length}
        <ul class="highlights" data-testid="highlights">
          {#each lines.notes as h (`${h.kind}|${h.title}|${h.text}`)}
            <li class="note {h.kind}">
              <h2 class="label">{h.title}</h2>
              <p>{h.text}</p>
            </li>
          {/each}
        </ul>
      {:else if !tierUps.length && !lines.firsts.length && !lines.ledgerNotes.length && !lines.reply}
        <p class="none" data-testid="no-highlights">Nothing stood out this time.</p>
      {/if}

      {#if spells.length || lines.ledgerNotes.length}
        <Page>
          <details class="ledger" data-testid="ledger" open>
            <summary><SectionHeading stamp="book">The ledger</SectionHeading></summary>
            {#each lines.ledgerNotes as h (`${h.kind}|${h.title}|${h.text}`)}
              <p class="ledger-note {h.kind}"><span class="label">{h.title}</span> {h.text}</p>
            {/each}
            {#if spells.length}
              <table class="paper-table" aria-label="Spell totals">
                <thead>
                  <tr><th>Spell</th><th>Casts</th><th>Damage</th><th>Kills</th></tr>
                </thead>
                <tbody>
                  {#each spells as s, i (`${s.member}|${s.spell}`)}
                    <tr>
                      <td>
                        <div class="spell">
                          <PortraitChip member={s.member} />
                          <em>{s.name}</em>
                        </div>
                        {#each notes[i] ?? [] as n (n)}
                          <span class="dead" data-testid="dead-note">{n}</span>
                        {/each}
                      </td>
                      <td>{s.casts}</td>
                      <td>{s.damage}</td>
                      <td>{s.kills}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            {/if}
          </details>
        </Page>
      {/if}

      {#if lines.reply}
        <p class="reply" data-testid="reply">{lines.reply}</p>
      {/if}
    </div>

    <Button onclick={() => game.leaveTripPage()} testid="back-to-desk">Back to the desk</Button>
  </section>
{/if}

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    height: 100%;
    font-family: var(--font-serif);
    padding: var(--space-3) var(--space-3) calc(var(--space-3) + 14px);
    background: linear-gradient(var(--parchment), var(--parchment-dark));
  }
  h1 {
    margin: 0;
    font-size: 26px;
    font-weight: normal;
  }
  header p {
    margin: 4px 0 0;
    font-size: 14px;
    font-style: italic;
    color: var(--ink-soft);
  }
  .mid {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-3);
    min-height: 0;
    overflow-y: auto;
    overflow-anchor: none;
    padding-block: 4px 6px;
  }
  /* Cards keep their content height and the column scrolls; shrinking them lets lists overprint the next card. */
  .mid > :global(*) {
    flex-shrink: 0;
  }
  .highlights {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .note {
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--line);
    border-left: 4px solid var(--accent);
    border-radius: var(--radius);
    background: var(--parchment);
  }
  .note.chain {
    border-left-color: var(--m-fire);
  }
  .note.proof {
    border-left-color: var(--m-ink);
  }
  .note.answered {
    border-left-color: var(--m-ink);
    font-style: italic;
  }
  .note.joined {
    border-left-color: var(--lamp);
  }
  h2 {
    margin: 0 0 2px;
    font-size: 13px;
    font-weight: normal;
    color: var(--ink-soft);
  }
  .note p {
    margin: 0;
    font-family: var(--font-script);
    font-size: 20px;
    line-height: 1.4;
  }
  .none {
    margin: 0;
    font-style: italic;
    color: var(--ink-soft);
  }
  summary {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary::after {
    content: '';
    width: 8px;
    height: 8px;
    border: solid var(--accent);
    border-width: 0 2px 2px 0;
    transform: rotate(-45deg);
    margin-right: 4px;
  }
  details[open] summary::after {
    transform: rotate(45deg);
  }
  .spell {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;
    overflow-wrap: anywhere;
  }
  .dead {
    display: block;
    font-size: 12px;
    font-style: italic;
    color: var(--ink-soft);
  }
  .note.tier {
    border-left-color: var(--lamp);
  }
  .ledger-note {
    margin: 0 0 var(--space-2);
    font-size: 14px;
  }
  .ledger-note .label {
    color: var(--ink-soft);
  }
  .reply {
    margin: 0;
    font-family: var(--font-script);
    font-size: 22px;
    color: var(--ink);
  }
  .page :global(.btn) {
    min-height: 56px;
    width: 100%;
    font-size: 18px;
  }
</style>
