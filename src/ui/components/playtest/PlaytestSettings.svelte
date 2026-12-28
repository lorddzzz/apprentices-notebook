<script lang="ts">
  import { onMount } from 'svelte';
  import { base64, type SendResult, testKey } from '../../../app/playtest/github';
  import { github, logger } from '../../../app/playtest/instance';
  import { cleanKey } from '../../../app/playtest/key';
  import { exportNotes } from '../../../app/playtest/outbox';
  import { settings } from '../../../app/playtest/settings.svelte';
  import { toast } from '../../../app/toasts.svelte';
  import ActionButton from '../common/ActionButton.svelte';
  import Card from '../common/Card.svelte';

  /** The Playtest part of Settings (PL-10). Without a key it is only the key field. */
  let typed = $state('');
  let testing = $state(false);
  let told = $state('');

  const RESULT: Record<SendResult, string> = {
    arrived: 'The key works.',
    later: 'GitHub could not be reached. Try again in a moment.',
    refused: 'GitHub does not accept this key. It may have expired.',
    unreachable: 'The key works, but it can’t write to the inbox. Check its repository and access.',
  };

  const problem = $derived(settings.now.problem);

  onMount(() => void logger.start());

  async function test(key: string): Promise<SendResult> {
    testing = true;
    told = 'Testing…';
    const result = await testKey(github, key);
    testing = false;
    told = RESULT[result];
    logger.tested(result);
    return result;
  }

  function keep(): void {
    const key = cleanKey(typed);
    if (!key) {
      told = 'That does not look like a GitHub key.';
      return;
    }
    typed = '';
    settings.set({ key, problem: null });
    void test(key);
  }

  function forget(): void {
    settings.set({ key: null, problem: null });
    told = 'Key forgotten. Revoke it on GitHub too if you are done with it.';
  }

  async function sendNow(): Promise<void> {
    const sent = await logger.flush();
    if (sent > 0) toast(sent === 1 ? 'Note sent' : `${sent} notes sent`);
    else if (logger.waiting > 0) told = 'Nothing went out. The notes are still here.';
  }

  async function share(): Promise<void> {
    const text = exportNotes(await logger.notes(), base64);
    const file = new File([text], 'playtest-notes.json', { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      // Closing the share sheet rejects; nothing was lost.
      await navigator.share({ files: [file] }).catch(() => {});
      return;
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(url);
  }
</script>

<Card tone="plain">
  <div class="playtest" data-testid="playtest-settings">
    <h3>Playtest notes</h3>
    {#if settings.now.key === null}
      <label for="playtest-key">GitHub key</label>
      <input
        id="playtest-key"
        type="password"
        bind:value={typed}
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        data-testid="playtest-key"
      />
      <ActionButton kind="secondary" label="Keep the key" disabled={typed.trim() === ''} onclick={keep} testid="playtest-key-keep" />
      <p class="hint">For the game’s maker. The key stays on this phone and turns on notes with a three-finger tap.</p>
    {:else}
      <p class="line" class:bad={problem !== null} data-testid="playtest-key-state">
        {problem ? 'Key needs renewing' : 'Key kept on this phone'}
      </p>
      <div class="row">
        <ActionButton kind="quiet" danger label="Forget key" onclick={forget} testid="playtest-key-forget" />
        <ActionButton kind="secondary" label="Test key" disabled={testing} onclick={() => settings.now.key && test(settings.now.key)} testid="playtest-key-test" />
      </div>
      <label class="switch">
        <input
          type="checkbox"
          checked={settings.now.backup}
          onchange={(e) => settings.set({ backup: e.currentTarget.checked })}
          data-testid="playtest-backup"
        />
        Show a Note button too
      </label>
      <p class="hint">Notes are public: anyone can read them on GitHub.</p>
    {/if}
    {#if told}<p class="hint" role="status" data-testid="playtest-told">{told}</p>{/if}
    {#if logger.waiting > 0}
      <p class="line" data-testid="playtest-waiting">
        {logger.waiting === 1 ? '1 note waits' : `${logger.waiting} notes wait`} on this phone{logger.sending ? ', sending' : ''}
      </p>
      <div class="row">
        <ActionButton kind="quiet" label="Export notes" onclick={share} testid="playtest-export" />
        {#if settings.now.key !== null}
          <ActionButton kind="secondary" label="Send now" disabled={logger.sending || problem !== null} onclick={sendNow} testid="playtest-send" />
        {/if}
      </div>
    {/if}
  </div>
</Card>

<style>
  .playtest {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    font-family: var(--font-serif);
    font-size: var(--type-md);
    color: var(--ink);
  }
  h3,
  .line,
  .hint {
    margin: 0;
    font-weight: normal;
  }
  h3 {
    font-size: var(--type-md);
  }
  .hint {
    font-size: var(--type-sm);
    color: var(--ink-soft);
  }
  .bad {
    color: var(--danger);
  }
  .row {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .switch {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--tap);
  }
  .switch input {
    width: 24px;
    height: 24px;
  }
  input[type='password'] {
    width: 100%;
    min-height: var(--tap);
    padding: 0 var(--space-2);
    border: 2px solid var(--line);
    border-radius: var(--radius);
    background: var(--parchment-dark);
    color: var(--ink);
    font: 16px var(--font-mono);
  }
  input:focus-visible {
    outline: 3px solid var(--select);
    outline-offset: 2px;
  }
</style>
