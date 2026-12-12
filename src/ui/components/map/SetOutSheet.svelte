<script lang="ts">
  import { DISTRICTS, type DistrictId } from '$data';
  import { DISTRICT_KIT } from '$data/districts/index';
  import { compiledFor, describeSpell, type Profile, tripParty } from '$engine';
  import type { StartAt } from '$engine/districts/types';
  import { drawingsOf, weightBand } from '$engine/drawing';
  import { mapNode, TUNED_FOR, TUNED_LINE } from '../../../app/city';
  import { startCheckpoint } from '../../../app/crossroads';
  import { DEPTH_WORDS } from '../../../app/drawing';
  import { href } from '../../../app/routes';
  import { DISTRICT_UI } from '../../districts';
  import { pageFacts } from '../../districts/inkedPage';
  import ActionButton from '../common/ActionButton.svelte';
  import Page from '../common/paper/Page.svelte';
  import PortraitChip from '../common/paper/PortraitChip.svelte';
  import SectionHeading from '../common/paper/SectionHeading.svelte';
  import Sheet from '../common/Sheet.svelte';

  interface Props {
    open: boolean;
    /** The district being left for; its checkpoint (if the city remembers one) is offered. */
    district?: DistrictId | null;
    /** The drawing slot of a drawn page (EN-7): the sheet describes it. */
    page?: 0 | 1 | 2 | null;
    profile: Profile;
    onclose: () => void;
    onsetout: (at: StartAt) => void;
  }

  let { open, district = null, page = null, profile, onclose, onsetout }: Props = $props();
  const place = $derived(district ? DISTRICTS[district].name : null);
  // A district only heard of has no door to set out for: its sheet holds the owner's line, how the
  // way is barred and the lock to try (T15b: these used to be written on the map).
  const heard = $derived.by(() => {
    const n = district ? mapNode(profile, district) : null;
    return n?.state === 'heard' ? n : null;
  });
  const lockLabel = $derived(district ? (DISTRICT_UI[district]?.thresholdLabel ?? 'Try the lock') : 'Try the lock');
  const roomCount = $derived(district ? (DISTRICT_KIT[district]?.rooms?.length ?? null) : null);
  const drawing = $derived(district === 'inkedPage' && page !== null ? (drawingsOf(profile)[page] ?? null) : null);

  // The doorway once reached (P5): the default start, the first room the other choice.
  const doorway = $derived(district ? startCheckpoint(profile, district) : null);
  let chosen = $state<StartAt | null>(null);
  const at = $derived<StartAt>(doorway ? (chosen ?? 'checkpoint') : 'start');
  $effect(() => {
    if (!open) chosen = null;
  });

  // Who goes out the door (the trip slots) and what each carries.
  const carried = $derived(
    tripParty(profile).map((m) => ({
      member: m,
      spells: compiledFor(profile, m).spells.map((s) => ({
        // DR1-12: the chain as steps (wrapping only between them), the charges apart.
        steps: describeSpell(s).split(' → '),
        charges: s.charges,
      })),
    })),
  );
  // One quiet line when some of the household stays home (not for a household that is all going).
  const staying = $derived(
    carried.length > 0 && carried.length < Math.min(3, profile.household.members.length)
      ? carried.length === 1
        ? 'Going alone.'
        : `${carried.length} of the household go; the rest stay home.`
      : null,
  );
  // The lower Seam is tuned for three (SM-11): fewer slotted is said once, quietly.
  const tunedLine = $derived(
    district === 'lowerSeam' && carried.length > 0 && carried.length < TUNED_FOR ? TUNED_LINE : null,
  );
</script>

<Sheet {open} title={heard ? heard.name : 'Set out?'} {onclose} size="tall">
  <Page>
    {#if heard}
      <section class="heard" data-testid="heard-sheet">
        <blockquote class="quote" data-testid="district-line">&ldquo;{heard.line}&rdquo;</blockquote>
        <hr class="rule" />
        <p class="barred" data-testid="district-barred">{heard.barred}</p>
        {#if heard.tryLock && district}
          <a class="lock" href={href('threshold', { d: district })} data-testid={`try-lock-${district}`}>
            {lockLabel}
          </a>
        {/if}
      </section>
    {:else}
      {#if place && !drawing}
        <p class="where" data-testid="setout-where">
          <strong>{place}</strong>{#if roomCount}<span>&ensp;·&ensp;{roomCount} rooms deep</span>{/if}
        </p>
      {/if}
      {#if drawing}
        <section class="drawn" data-testid="drawn-page">
          <h3>{drawing.name}</h3>
          <p class="depth">{DEPTH_WORDS[weightBand(drawing)]}</p>
          <ul>
            {#each pageFacts(drawing) as fact (fact)}<li>{fact}</li>{/each}
          </ul>
        </section>
      {/if}
      {#if carried.length === 0}
        <p class="hint" data-testid="no-party">
          Nobody is in a trip slot. Pick the party on the study's shelf, then come back.
        </p>
      {:else}
        <SectionHeading stamp="party">The party</SectionHeading>
        <p class="hint">
          The party takes only what is inscribed. Charges do not come back until you return home, and
          if everyone falls, whatever you found is lost.
        </p>
        <ul class="carry" data-testid="carry">
          {#each carried as c (c.member)}
            <li class="member">
              <PortraitChip member={c.member} />
              {#if c.spells.length === 0}
                <span class="none">no spells inscribed</span>
              {:else}
                <ul class="spells">
                  {#each c.spells as sp, i (i)}
                    <li class="spell" data-testid="spell">
                      <span class="chain">{#each sp.steps as step, k (k)}<span class="step">{step}{#if k < sp.steps.length - 1}&nbsp;→{/if}</span>{/each}</span>
                      <span class="charges">{sp.charges} charges</span>
                    </li>
                  {/each}
                </ul>
              {/if}
            </li>
          {/each}
        </ul>
        {#if staying}<p class="staying" data-testid="staying">{staying}</p>{/if}
        {#if tunedLine}<p class="staying" data-testid="tuned">{tunedLine}</p>{/if}
      {/if}
      {#if doorway && carried.length > 0}
        <fieldset class="starts" data-testid="starts">
          <legend>Where to start</legend>
          <label class:on={at === 'checkpoint'}>
            <input
              type="radio"
              name="start"
              value="checkpoint"
              checked={at === 'checkpoint'}
              onchange={() => (chosen = 'checkpoint')}
              data-testid="start-checkpoint"
            />
            <span>
              <strong>{doorway}</strong>
              <small>Start past it, at full health and charges. The rooms before it are skipped.</small>
            </span>
          </label>
          <label class:on={at === 'start'}>
            <input
              type="radio"
              name="start"
              value="start"
              checked={at === 'start'}
              onchange={() => (chosen = 'start')}
              data-testid="start-first"
            />
            <span>
              <strong>The first room</strong>
              <small>The whole way in.</small>
            </span>
          </label>
        </fieldset>
      {/if}
    {/if}
  </Page>
  <div class="row">
    <ActionButton kind="quiet" onclick={onclose} testid="not-yet">Not yet</ActionButton>
    {#if !heard}
      <ActionButton disabled={carried.length === 0} onclick={() => onsetout(at)} testid="set-out">Set out</ActionButton>
    {/if}
  </div>
</Sheet>

<style>
  /* The sheet's paper is the kit's page: its ink tokens, its fonts, its dividers. */
  .heard {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-2);
    padding-top: var(--space-2);
  }
  .quote {
    margin: 0;
    font-family: var(--font-hand-small);
    font-style: italic;
    font-size: 19px;
    color: var(--home-ink);
  }
  .rule {
    width: 100%;
    height: 0;
    margin: 0;
    border: 0;
    border-top: 1px solid var(--line);
  }
  .barred {
    margin: 0;
    font-size: var(--type-md);
    font-style: italic;
    color: var(--home-ink-soft);
  }
  .lock {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 var(--space-2);
    min-height: var(--tap);
    white-space: nowrap;
    border: 2px solid var(--accent);
    border-radius: var(--radius);
    color: var(--accent);
    font-weight: bold;
    text-decoration: none;
  }
  .hint {
    margin: 0 0 var(--space-2);
    font-size: var(--type-sm);
    color: var(--home-ink-soft);
  }
  .drawn {
    margin: var(--space-2) 0;
    padding: var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }
  .drawn h3 {
    margin: 0;
    font-family: var(--hand);
    font-size: 20px;
    font-weight: normal;
  }
  .drawn .depth {
    margin: 0;
    font-size: 13px;
    font-style: italic;
    color: var(--home-ink-soft);
  }
  .drawn ul {
    margin: var(--space-1) 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--type-sm);
  }
  .where {
    margin: var(--space-1) 0 var(--space-2);
    font-size: var(--type-md);
  }
  .where span {
    color: var(--home-ink-soft);
    font-size: var(--type-sm);
  }
  .carry {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 15px;
  }
  .carry li.member {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    text-align: left;
    padding: var(--space-1) 0;
    border-top: 1px solid var(--line);
  }
  .carry li.member:last-child {
    border-bottom: 1px solid var(--line);
  }
  .none {
    font-size: var(--type-sm);
    color: var(--home-ink-soft);
  }
  .spells {
    align-self: stretch;
    margin: 0;
    padding: 0 0 0 40px;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .spell {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
    font-size: var(--type-sm);
    color: var(--home-ink-soft);
  }
  .chain {
    display: flex;
    flex-wrap: wrap;
    column-gap: 0.3em;
    min-width: 0;
  }
  .step {
    white-space: nowrap;
  }
  .charges {
    flex: none;
    white-space: nowrap;
    font-size: 13px;
  }
  .staying {
    margin: var(--space-2) 0 0;
    font-size: 13px;
    font-style: italic;
    color: var(--home-ink-soft);
  }
  .starts {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: var(--space-3) 0 0;
    padding: 0;
    border: 0;
  }
  .starts legend {
    padding: 0;
    margin-bottom: var(--space-2);
    font-variant-caps: all-small-caps;
    letter-spacing: 0.06em;
    font-size: var(--type-md);
    color: var(--home-wood-dark);
  }
  .starts label {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    min-height: 44px;
    box-sizing: border-box;
    padding: var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .starts label.on {
    border: 2px solid var(--home-ink);
    padding: calc(var(--space-2) - 1px);
    background: var(--home-paper-dark);
  }
  .starts input {
    margin: 4px 0 0;
    width: 20px;
    height: 20px;
    flex: none;
    accent-color: var(--home-ink);
  }
  .starts span {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .starts small {
    font-size: 13px;
    color: var(--home-ink-soft);
  }
  .row {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    margin-top: var(--space-3);
  }
  .row :global(.action) {
    min-height: 44px;
  }
</style>
