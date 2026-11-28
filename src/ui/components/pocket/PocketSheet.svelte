<script lang="ts">
  import { NO_TOOL } from '../../../app/study';
  import CodexEntry from '../codex/CodexEntry.svelte';
  import Button from '../common/Button.svelte';
  import Sheet from '../common/Sheet.svelte';
  import Unseen from '../common/Unseen.svelte';
  import LatticeEditor from '../lattice/LatticeEditor.svelte';
  import type { PocketController } from './pocketController.svelte';
  import { searchCodex } from './pocketSource';
  import type { PocketContext, PocketSource, PocketTab } from './pocketTypes';

  /**
   * FT-24..26 (FT-D11). The pocket notebook: one tall sheet from any trip screen with the party's
   * pages (read-only), the field notes and a Codex lookup. It only reads its `source`; the screen
   * behind keeps its state. "Open in the Study" shows only when `doorway` is given (a quiet
   * doorway), and goes through that route's own draft and Done lifecycle.
   * `open` overrides the controller's state for a parent that owns the toggle (the fight).
   */
  interface Props {
    controller: PocketController;
    context: PocketContext;
    /** The one filled button's name, per screen: "Back to the fight". */
    primaryLabel: string;
    source: PocketSource;
    doorway?: { open: () => void } | null;
    onclose: () => void;
    open?: boolean;
  }

  let { controller, context, primaryLabel, source, doorway = null, onclose, open }: Props = $props();

  const TABS: readonly (readonly [PocketTab, string])[] = [
    ['lattices', 'Lattices'],
    ['log', 'Log'],
    ['codex', 'Codex'],
  ];

  const isOpen = $derived(open ?? controller.isOpen);
  const page = $derived(controller.page(source.pages, source.party));
  const seat = $derived(controller.seatOf(source.party));
  const found = $derived(searchCodex(source.known, controller.query));
  const knownRows = $derived(source.known.rows.filter((r) => r.known));
  const unseenCount = $derived(source.known.rows.length - knownRows.length);
  const searching = $derived(controller.query.trim() !== '');
  const recent = $derived(
    controller.recent.flatMap((id) => {
      const row = source.known.rows.find((r) => r.known && r.entry.id === id);
      return row ? [row] : [];
    }),
  );
  const reading = $derived(
    controller.entry === null
      ? null
      : (source.known.rows.find((r) => r.known && r.entry.id === controller.entry) ?? null),
  );

  function close(): void {
    controller.close();
    onclose();
  }

  function openStudy(): void {
    doorway?.open();
    close();
  }
</script>

<Sheet open={isOpen} title="Pocket notebook" size="tall" onclose={close}>
  <div class="pocket" data-testid="pocket-sheet" data-context={context}>
    <div class="tabs" role="tablist" aria-label="Pocket notebook">
      {#each TABS as [id, name] (id)}
        <button
          type="button"
          role="tab"
          class:on={controller.tab === id}
          aria-selected={controller.tab === id}
          data-testid="pocket-tab-{id}"
          onclick={() => controller.setTab(id)}>{name}</button
        >
      {/each}
    </div>

    {#if controller.tab === 'lattices'}
      <div class="lattices" data-testid="pocket-lattices">
        {#if page && seat}
          <LatticeEditor
            readonly
            sessionKey={controller.sessionKey(seat)}
            lattice={page.lattice}
            compiled={page.compiled}
            capacity={page.capacity}
            slots={page.slots}
            tool={NO_TOOL}
            ontool={() => {}}
            onsocket={() => {}}
            member={seat}
            members={source.party.map((p) => p.id)}
            onmember={(m) => controller.selectSeat(m)}
            inventions={page.inventions}
            glyphs={page.glyphs}
            witnessed={page.witnessed}
          />
        {:else}
          <p class="empty">No pages in the party.</p>
        {/if}
      </div>
      {#if doorway}
        <Button
          variant="quiet"
          label="Open in the Study"
          testid="pocket-open-study"
          onclick={openStudy}
        />
      {/if}
    {:else if controller.tab === 'log'}
      <div class="log" data-testid="pocket-log">
        {#if source.log && source.log.actions.length > 0}
          {#each source.log.actions as a (a.actionId)}
            <section data-testid="pocket-log-action">
              <h3>Round {a.round}</h3>
              <ol>
                {#each a.steps as s (s.n)}
                  <li value={s.n} data-n={s.n}><b class="n">{s.n}</b> {s.text}</li>
                {/each}
              </ol>
            </section>
          {/each}
        {:else}
          <p class="empty" data-testid="pocket-log-empty">Nothing yet</p>
        {/if}
      </div>
    {:else}
      <div class="codex" data-testid="pocket-codex">
        {#if reading}
          <Button
            variant="quiet"
            label="Back to the list"
            onclick={() => (controller.entry = null)}
          />
          <CodexEntry entry={reading.entry} known fine={reading.fine} lineText={source.known.lineText} />
        {:else}
          <input
            type="search"
            class="search"
            placeholder="Look up a rune, method, solvent…"
            aria-label="Look up in the Codex"
            data-testid="pocket-search"
            bind:value={controller.query}
          />
          {#if searching}
            <ul class="results" data-testid="pocket-results">
              {#each found as row (row.entry.id)}
                <li>
                  <button type="button" onclick={() => controller.read(row.entry.id)}
                    >{row.entry.title}</button
                  >
                </li>
              {:else}
                <li class="empty">Nothing in the notebook by that name.</li>
              {/each}
            </ul>
          {:else}
            {#if recent.length > 0}
              <h3>Recent</h3>
              <ul class="results" data-testid="pocket-recent">
                {#each recent as row (row.entry.id)}
                  <li>
                    <button type="button" onclick={() => controller.read(row.entry.id)}
                      >{row.entry.title}</button
                    >
                  </li>
                {/each}
              </ul>
            {/if}
            <h3>The notebook</h3>
            <ul class="results" data-testid="pocket-all">
              {#each knownRows as row (row.entry.id)}
                <li>
                  <button type="button" onclick={() => controller.read(row.entry.id)}
                    >{row.entry.title}</button
                  >
                </li>
              {/each}
              {#if unseenCount > 0}
                <li class="unseen"><Unseen shape="chip" /> <span>{unseenCount} not seen yet</span></li>
              {/if}
            </ul>
          {/if}
        {/if}
      </div>
    {/if}

    <Button label={primaryLabel} testid="pocket-primary" onclick={close} />
  </div>
</Sheet>

<style>
  .pocket {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .tabs {
    display: flex;
    gap: var(--space-1);
  }
  .tabs button {
    flex: 1;
    min-height: 40px;
    border: 1px solid var(--line);
    border-bottom-width: 3px;
    border-radius: 8px 8px 0 0;
    background: none;
    color: var(--ink-soft);
    font-family: inherit;
    font-size: var(--type-md, 16px);
    cursor: pointer;
  }
  .tabs button.on {
    border-bottom-color: var(--accent);
    color: var(--ink);
    background: var(--parchment);
  }
  .tabs button:focus-visible {
    outline: 3px solid var(--select);
    outline-offset: -3px;
  }
  /* The editor fills a height it is given; 351 px wide is the sheet body of a 375 px phone. */
  .lattices {
    position: relative;
    height: min(440px, 52dvh);
    overflow: hidden;
    border-radius: 8px;
  }
  .empty {
    margin: 0;
    color: var(--ink-soft);
    font-style: italic;
  }
  h3 {
    margin: var(--space-2) 0 var(--space-1);
    font-size: 14px;
    font-weight: normal;
    color: var(--accent);
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 14px;
    line-height: 1.45;
  }
  .n {
    display: inline-block;
    min-width: 1.6em;
    color: var(--accent);
  }
  .search {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--tap);
    padding: 0 var(--space-2);
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--parchment);
    color: var(--ink);
    font-family: inherit;
    font-size: 16px;
  }
  .results {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    margin: var(--space-1) 0 0;
    padding: 0;
    list-style: none;
  }
  .results button {
    min-height: 40px;
    padding: 0 var(--space-2);
    border: 1px solid var(--line);
    border-radius: 8px;
    background: none;
    color: var(--ink);
    font-family: inherit;
    font-size: 15px;
    cursor: pointer;
  }
  .results .unseen {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--ink-soft);
    font-size: 14px;
  }
  .results .empty {
    flex-basis: 100%;
  }
</style>
