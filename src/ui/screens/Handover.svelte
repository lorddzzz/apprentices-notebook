<script lang="ts">
  import { GIFT_LINE, HANDOVER_PAGES, OWNER_FULL_NAME } from '$data/ending';
  import { nameOf } from '$engine';
  import { endingOf, handover, missingGifts } from '$engine/drawing';
  import { lastPageAction, originOf } from '../../app/drawing';
  import { game } from '../../app/instance';
  import { go, router } from '../../app/router.svelte';
  import { toast } from '../../app/toasts.svelte';
  import ActionButton from '../components/common/ActionButton.svelte';
  import Card from '../components/common/Card.svelte';
  import EndingScene from '../components/ending/EndingScene.svelte';

  // What the scene will teach, read once on arrival: after the handover nothing is missing any more.
  const gifts = missingGifts(game.profile);
  // A replay goes back to where it was opened from (the map's door row by default).
  const origin = originOf(router.params.get('from'), 'map');
  let page = $state(0);
  let closed = $state(false);
  const last = $derived(page === HANDOVER_PAGES.length - 1);
  // `*like this*` is the owner underlining a line.
  const parts = (text: string) => text.split('*').map((t, i) => ({ t, em: i % 2 === 1 }));

  function next() {
    if (!last) {
      page += 1;
      return;
    }
    // A replay closes nothing and writes nothing: it goes back.
    if (lastPageAction(game.profile) === 'return') {
      go(origin);
      return;
    }
    // Closing the last page is what the handover is; leaving earlier loses nothing.
    const refused = game.updateProfile(handover);
    if (refused) {
      toast(refused);
      return;
    }
    closed = true;
  }
  const replay = $derived(endingOf(game.profile).handover && !closed);
</script>

<section class="handover" data-world="home" data-testid="handover">
  <EndingScene menu>
    <div class="stage">
      {#if !closed}<span class="count" data-testid="handover-count">{page + 1} / {HANDOVER_PAGES.length}</span>{/if}
      <div class="letter">
        <Card>
          {#if closed}
            <div class="leaf" data-testid="handover-close">
              <p class="body">The owner takes a seat on the bench. The drawing table is on the desk.</p>
              {#if gifts.length > 0}
                <ul class="gifts" data-testid="handover-gifts">
                  {#each gifts as id (id)}
                    <li><b>{nameOf(id)}</b> learned <em>{GIFT_LINE}</em></li>
                  {/each}
                </ul>
              {/if}
            </div>
          {:else}
            <!-- A tap on the page turns it; only the button closes the last one. -->
            <button type="button" class="leaf" onclick={() => !last && next()} data-testid="handover-page">
              <span class="body" data-page={page}>
                {#each parts(HANDOVER_PAGES[page] ?? '') as s, i (i)}{#if s.em}<em>{s.t}</em>{:else}{s.t}{/if}{/each}
                {#if last}<span class="sig" data-testid="handover-signature">{OWNER_FULL_NAME}</span>{/if}
              </span>
            </button>
          {/if}
        </Card>
      </div>
      <div class="actions">
        {#if closed}
          <ActionButton onclick={() => go('credits')} testid="handover-credits">Read the credits</ActionButton>
          <ActionButton kind="quiet" onclick={() => go('study')} testid="handover-study">To the study</ActionButton>
        {:else}
          <ActionButton onclick={next} testid="handover-next">
            {last ? (replay ? 'Close the book' : 'Close the page') : 'Turn the page'}
          </ActionButton>
        {/if}
      </div>
    </div>
  </EndingScene>
</section>

<style>
  .handover {
    height: 100%;
  }
  .stage {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: var(--space-2);
    height: 100%;
    padding: calc(var(--tap) + var(--space-3) + var(--safe-top)) var(--space-3) calc(var(--space-3) + 14px);
  }
  .count {
    align-self: flex-end;
    font: 700 14px var(--mono);
    color: var(--home-paper);
  }
  .letter {
    flex: none;
    height: 280px;
    display: flex;
  }
  .letter :global(.card) {
    flex: 1;
    min-width: 0;
    padding: 0;
    overflow: hidden;
    display: flex;
  }
  .leaf {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: var(--space-2) var(--space-3);
    border: 0;
    background: transparent;
    text-align: left;
    color: var(--ink);
  }
  .sig {
    display: block;
    margin-top: 14px;
    text-align: right;
    font-style: italic;
  }
  .body {
    display: block;
    margin: 0;
    font-family: var(--hand);
    font-size: var(--type-lg);
    line-height: 26px;
  }
  .gifts {
    margin: var(--space-3) 0 0;
    padding: 0;
    list-style: none;
    font-family: var(--font-hand-small);
    font-style: italic;
    font-size: 18px;
  }
  .gifts li {
    padding: var(--space-1) 0;
  }
  .gifts em {
    font-style: normal;
    color: var(--ink-soft);
  }
  .actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .actions :global(.action) {
    width: 100%;
    min-height: 56px;
    font-size: 18px;
  }
  .actions :global(.quiet) {
    min-height: var(--tap);
    color: var(--home-paper);
  }
</style>
