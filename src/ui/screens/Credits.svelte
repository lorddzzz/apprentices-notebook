<script lang="ts">
  import { APPRENTICES, DISTRICTS } from '$data';
  import { OWNER } from '$data/apprentices/owner';
  import { CREDITS_LINES, OWNER_FULL_NAME } from '$data/ending';
  import { creditsOf, endingOf, seeCredits } from '$engine/drawing';
  import { namedTitle } from '../../app/describe';
  import { creditsFallback, originOf } from '../../app/drawing';
  import { game } from '../../app/instance';
  import { go, router } from '../../app/router.svelte';
  import { placeInText } from '../../app/tripviews';
  import ActionButton from '../components/common/ActionButton.svelte';
  import { isTap, rollStep, seenOnce } from '../components/ending/creditsRoll';
  import EndingScene from '../components/ending/EndingScene.svelte';
  import ApprenticePortrait from '../components/study/ApprenticePortrait.svelte';
  import { crestFor } from '../districts';

  // Read once on arrival: the scroll is a record of the moment, not a live view.
  const profile = game.profile;
  const credits = creditsOf(profile);
  // Skip returns to where the credits were opened from; read once, as the roll is.
  const origin = originOf(router.params.get('from'), creditsFallback(profile));
  const keepers = credits.household.map((id) => {
    const def = id === 'owner' ? OWNER.owner : APPRENTICES[id];
    return { id, def, name: id === 'owner' ? OWNER_FULL_NAME : def.name };
  });
  const { biggest } = credits;
  const chainLine = biggest
    ? CREDITS_LINES.chain
        .replace('{chain}', () => String(biggest.chain))
        .replace('{caster}', () => placeInText(APPRENTICES[biggest.caster].name))
        .replace('{name}', () => biggest.name)
    : null;
  const tally = CREDITS_LINES.tally
    .replace('{trips}', () => String(credits.trips))
    .replace('{casts}', () => String(credits.casts));

  // Seen at the end, on Skip, or on leaving any other way (history back, a reduced-motion list
  // that was never scrolled to the end): the first of them writes, the rest do nothing.
  const finish = seenOnce(
    () => endingOf(game.profile).creditsSeen,
    () => game.updateProfile(seeCredits),
  );
  $effect(() => finish);

  const reduced =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let win = $state<HTMLElement | null>(null);
  let paused = $state(false);

  // The roll is the window's own scroll position, so a swipe scrolls by hand and the roll goes on
  // from where the reader left it. A touch holds the roll; a tap (short, still) pauses or resumes it.
  $effect(() => {
    const el = win;
    if (reduced || !el) return;
    let raf = 0;
    let last = 0;
    let pos = el.scrollTop;
    const frame = (t: number): void => {
      if (last && !paused && !touching) {
        const max = el.scrollHeight - el.clientHeight;
        const step = rollStep(pos, el.scrollTop, t - last, max);
        pos = step.pos;
        el.scrollTop = pos;
        if (step.atEnd) {
          finish();
          return;
        }
      }
      last = t;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  });

  // `touching` follows the one pointer that pressed the window itself. Any end of that pointer
  // (up, cancel, or capture lost after a mouse release outside) clears it; presses on nested
  // controls (Back to the study) are theirs and never hold or toggle the roll.
  let touching = false;
  let activePointer: number | null = null;
  let down = { x: 0, y: 0, t: 0 };
  function press(e: PointerEvent): void {
    if ((e.target as Element).closest('button, a, input, select, textarea')) return;
    if (activePointer !== null) return;
    activePointer = e.pointerId;
    touching = true;
    down = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    if (e.pointerType === 'mouse') win?.setPointerCapture(e.pointerId);
  }
  function endPointer(e: PointerEvent): boolean {
    if (e.pointerId !== activePointer) return false;
    activePointer = null;
    touching = false;
    return true;
  }
  function release(e: PointerEvent): void {
    if (endPointer(e) && isTap(e.clientX - down.x, e.clientY - down.y, e.timeStamp - down.t))
      paused = !paused;
  }
  function onscroll(): void {
    if (win && win.scrollTop >= win.scrollHeight - win.clientHeight - 1) finish();
  }
  function skip(): void {
    finish();
    go(origin);
  }
</script>

<section class="credits" data-world="home" data-testid="credits">
  <EndingScene dim>
    <!-- Controls come first in DOM order so Tab reaches them before the scroller and its end button. -->
    <div class="skip">
      {#if !reduced}
        <ActionButton
          kind="secondary"
          onclick={() => (paused = !paused)}
          testid="credits-pause">{paused ? 'Resume' : 'Pause'}</ActionButton
        >
      {/if}
      <ActionButton kind="secondary" onclick={skip} testid="credits-skip">Skip</ActionButton>
    </div>
    <!-- A scrollable region is focusable so the keyboard can scroll it (WCAG 2.1.1). The pointer
         handlers only add tap-to-pause; the Pause button is the keyboard path (WCAG 2.2.2). -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <!-- biome-ignore lint/a11y/useSemanticElements: a section here trips noNoninteractiveTabindex -->
    <div
      class="window"
      bind:this={win}
      onpointerdown={press}
      onpointerup={release}
      onpointercancel={endPointer}
      onlostpointercapture={endPointer}
      {onscroll}
      role="region"
      aria-label="Credits"
      tabindex={0}
      data-testid="credits-window"
    >
      <div class="reel" data-testid="credits-reel">
        <h1>The Apprentice’s Notebook</h1>

        <h2>{CREDITS_LINES.household}</h2>
        <ul class="kept-list" data-testid="credits-household">
          {#each keepers as k (k.id)}
            <li class="kept">
              <ApprenticePortrait def={k.def} size={64} />
              <span>{k.name}</span>
            </li>
          {/each}
        </ul>

        <h2>{CREDITS_LINES.districts}</h2>
        <ul class="place-list" data-testid="credits-districts">
          {#each credits.districts as d (d)}
            {@const crest = crestFor(d, 96)}
            <li class="place">
              <span class="sigil">{@render crest()}</span>
              <span>{DISTRICTS[d].name}</span>
            </li>
          {/each}
        </ul>

        <h2>{CREDITS_LINES.idioms}</h2>
        {#each credits.idioms as i (i)}<p>{namedTitle(i)}</p>
        {:else}<p class="soft">{CREDITS_LINES.noIdioms}</p>{/each}

        <h2>{CREDITS_LINES.counts}</h2>
        <p>{tally}</p>
        {#if chainLine}<p>{chainLine}</p>{/if}

        <p class="close">{CREDITS_LINES.close}</p>
        <div class="end">
          <ActionButton onclick={() => go('study')} testid="credits-back">Back to the study</ActionButton>
        </div>
      </div>
    </div>
    <p class="paused" role="status" data-testid="credits-paused">
      {#if paused}Paused. Tap or press Resume to go on.{/if}
    </p>
  </EndingScene>
</section>

<style>
  .credits {
    height: 100%;
  }
  /* The scroll starts below the Skip button, so no line passes under it. Sizes come from the
     window itself (container units), never the viewport: the 1000 px column cap holds. */
  .window {
    position: absolute;
    inset: calc(var(--tap) + var(--space-3) + var(--safe-top)) 0 0;
    container-type: size;
    overflow-y: auto;
    overscroll-behavior: contain;
    touch-action: pan-y;
  }
  .reel {
    padding: 60cqh var(--space-4) 50cqh;
    text-align: center;
    font-family: var(--hand);
    color: var(--home-paper);
  }
  h1 {
    margin: 0 0 var(--space-4);
    font-size: 44px;
    font-weight: normal;
    line-height: 1.1;
    color: var(--home-lamp);
  }
  h2 {
    margin: var(--space-4) 0 var(--space-2);
    font-family: var(--font-serif);
    font-size: 13px;
    font-weight: normal;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--home-paper-deep);
  }
  p {
    margin: 0 0 var(--space-1);
    font-size: 22px;
    line-height: 30px;
  }
  .soft {
    font-style: italic;
    color: var(--home-paper-deep);
  }
  .close {
    margin-top: var(--space-4);
    font-size: 26px;
  }
  .kept-list,
  .place-list {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .kept {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    min-width: 84px;
    font-size: var(--type-lg);
  }
  .place-list {
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
  }
  .place {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-height: 120px;
    gap: var(--space-1);
    font-size: 22px;
  }
  .sigil {
    display: grid;
    place-items: center;
    width: 96px;
    height: 96px;
  }
  .end {
    margin-top: var(--space-5, 32px);
  }
  .end :global(.action) {
    width: 100%;
    min-height: 56px;
  }
  .paused {
    position: absolute;
    left: 0;
    right: 0;
    bottom: calc(var(--space-3) + var(--safe-bottom, 0px));
    margin: 0;
    text-align: center;
    font: 14px var(--font-serif);
    color: var(--home-paper-deep);
    pointer-events: none;
  }
  .skip {
    position: absolute;
    top: calc(var(--space-1) + var(--safe-top));
    right: var(--space-1);
    z-index: 1;
    display: flex;
    gap: var(--space-1);
  }
  .window:focus-visible {
    outline: 2px solid var(--home-lamp);
    outline-offset: -4px;
  }
  .skip :global(.action) {
    color: var(--home-paper);
    background: rgba(42, 29, 21, 0.55);
  }
  /* Without motion the credits are a page to scroll; Skip and the end button still leave. */
  @media (prefers-reduced-motion: reduce) {
    .reel {
      padding-block: var(--space-4) var(--space-6, 48px);
    }
  }
</style>
