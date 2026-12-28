<script lang="ts">
  import { onMount } from 'svelte';
  import type { PlaytestLogger } from '../../../app/playtest/logger.svelte';
  import type { NoteType, Point } from '../../../app/playtest/note';
  import { blobOf, MARK_HALO, MARK_INK, PEN, PIN_RADIUS } from '../../../app/playtest/picture';
  import ActionButton from '../common/ActionButton.svelte';

  /** Writing a note (PL-7 to PL-9): the picture to mark, the words, and the way out. */
  interface Props {
    logger: PlaytestLogger;
  }

  let { logger }: Props = $props();

  const TYPES: [NoteType, string][] = [
    ['bug', 'Bug'],
    ['ux', 'Feel'],
    ['art', 'Art'],
    ['performance', 'Slow'],
    ['other', 'Other'],
  ];
  /** Points closer than this share of the picture add nothing to a line. */
  const STEP = 0.004;

  let tool = $state<'pen' | 'pin'>('pen');
  let line = $state.raw<[number, number][]>([]);
  let sure = $state(false);
  let stage = $state<SVGSVGElement>();
  let files = $state<HTMLInputElement>();
  /** The part of the window the keyboard leaves free. */
  let free = $state.raw({ top: 0, height: window.innerHeight });

  /** While the keyboard is up only the picture, the words and the way out are left. */
  const typing = $derived(free.height < window.innerHeight * 0.75);

  const draft = $derived(logger.draft);
  const shot = $derived(draft?.shot ?? null);
  const picture = $derived(draft?.picture ?? null);
  const pins = $derived(draft?.marks.flatMap((m) => (m.kind === 'pin' ? [m] : [])) ?? []);

  let src = $state<string | null>(null);
  $effect(() => {
    if (!picture) {
      src = null;
      return;
    }
    const url = URL.createObjectURL(blobOf(picture));
    src = url;
    return () => URL.revokeObjectURL(url);
  });

  onMount(() => {
    const view = window.visualViewport;
    if (!view) return;
    const fit = (): void => {
      free = { top: view.offsetTop, height: view.height };
    };
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
    };
  });

  function at(e: PointerEvent): [number, number] {
    const box = stage?.getBoundingClientRect();
    if (!box) return [0, 0];
    const inside = (n: number): number => Math.min(1, Math.max(0, n));
    return [inside((e.clientX - box.left) / box.width), inside((e.clientY - box.top) / box.height)];
  }

  function down(e: PointerEvent): void {
    if (!e.isPrimary || e.button > 0) return;
    if (tool === 'pin') {
      const [x, y] = at(e);
      logger.addMark({ kind: 'pin', x, y });
      return;
    }
    stage?.setPointerCapture(e.pointerId);
    line = [at(e)];
  }

  function move(e: PointerEvent): void {
    const last = line.at(-1);
    if (!e.isPrimary || !last) return;
    const next = at(e);
    if (Math.hypot(next[0] - last[0], next[1] - last[1]) >= STEP) line = [...line, next];
  }

  function up(): void {
    if (line.length > 0) logger.addMark({ kind: 'stroke', points: line });
    line = [];
  }

  const path = (points: readonly Point[], w: number, h: number): string =>
    // A dot still needs a segment to show its round ends.
    [points[0], ...points].map((p) => (p ? `${p[0] * w},${p[1] * h}` : '')).join(' ');

  function discard(): void {
    if (sure) void logger.discard();
    sure = true;
  }

  function pick(): void {
    const file = files?.files?.[0];
    if (files) files.value = '';
    if (file) void logger.attach(file);
  }
</script>

{#if draft}
  <div
    class="panel"
    class:typing
    role="dialog"
    aria-label="Playtest note"
    style:top="{free.top}px"
    style:height="{free.height}px"
    data-testid="playtest-panel"
  >
    <header>
      <ActionButton
        kind="quiet"
        danger
        label={sure ? 'Really discard?' : 'Discard'}
        onclick={discard}
        testid="playtest-discard"
      />
      {#if logger.canRetake}
        <ActionButton kind="quiet" label="Hide" onclick={() => logger.hide()} testid="playtest-hide" />
      {/if}
      <ActionButton label="Save" disabled={!logger.canSave} onclick={() => logger.save()} testid="playtest-save" />
    </header>

    {#if src && shot}
      <div class="stage">
        <div class="picture" style:--shape={shot.width / shot.height}>
          <img {src} alt="The game when the note began" draggable="false" />
          <svg
            bind:this={stage}
            viewBox="0 0 {shot.width} {shot.height}"
            role="application"
            aria-label="Draw on the picture"
            onpointerdown={down}
            onpointermove={move}
            onpointerup={up}
            onpointercancel={() => (line = [])}
            data-testid="playtest-stage"
          >
            {#snippet stroke(points: readonly Point[])}
              {@const d = path(points, shot.width, shot.height)}
              <polyline points={d} stroke={MARK_HALO} stroke-width={PEN * shot.width * 2} />
              <polyline points={d} stroke={MARK_INK} stroke-width={PEN * shot.width} />
            {/snippet}
            {#each draft.marks as mark, i (i)}
              {#if mark.kind === 'stroke'}
                {@render stroke(mark.points)}
              {:else}
                {@const r = PIN_RADIUS * shot.width}
                <g transform="translate({mark.x * shot.width} {mark.y * shot.height})">
                  <circle {r} fill={MARK_INK} stroke={MARK_HALO} stroke-width={r * 0.2} />
                  <text fill={MARK_HALO} font-size={r * 1.2}>{mark.n}</text>
                </g>
              {/if}
            {/each}
            {#if line.length > 0}{@render stroke(line)}{/if}
          </svg>
        </div>
      </div>
      <div class="tools">
        <button type="button" class="tool" aria-pressed={tool === 'pen'} onclick={() => (tool = 'pen')} data-testid="playtest-pen">Pen</button>
        <button type="button" class="tool" aria-pressed={tool === 'pin'} onclick={() => (tool = 'pin')} data-testid="playtest-pin">Pin</button>
        <button type="button" class="tool" disabled={draft.marks.length === 0} onclick={() => logger.undo()} data-testid="playtest-undo">Undo</button>
        <button type="button" class="tool" disabled={draft.marks.length === 0} onclick={() => logger.clearMarks()} data-testid="playtest-clear">Clear</button>
      </div>
    {:else}
      <div class="stage empty" data-testid="playtest-no-picture">
        <p>{logger.missing ?? (draft.pictureLost ? 'The picture did not fit on the phone.' : 'No picture yet.')}</p>
      </div>
    {/if}

    <div class="tools">
      {#if logger.canRetake}
        <button type="button" class="tool" onclick={() => logger.retake()} data-testid="playtest-retake">
          {picture ? 'Retake' : 'Take picture'}
        </button>
      {/if}
      <button type="button" class="tool" onclick={() => files?.click()} data-testid="playtest-attach">
        Attach a screenshot
      </button>
      <input bind:this={files} type="file" accept="image/*" hidden onchange={pick} data-testid="playtest-file" />
    </div>

    {#if shot}
      <p class="named" data-testid="playtest-named">
        {#each pins as pin (pin.n)}
          <span>{pin.n}: {pin.under[0]?.label ?? pin.under[0]?.testid ?? pin.under[0]?.art ?? 'no name here'}</span>
        {:else}
          A pin names what it lands on.
        {/each}
      </p>
    {/if}

    <fieldset class="tools" aria-label="What kind of note">
      {#each TYPES as [type, label] (type)}
        <button type="button" class="tool" aria-pressed={draft.type === type} onclick={() => logger.setType(type)} data-testid="playtest-type-{type}">{label}</button>
      {/each}
    </fieldset>

    <textarea
      rows="3"
      aria-label="Your note"
      placeholder="What did you notice?"
      value={draft.text}
      oninput={(e) => logger.edit({ text: e.currentTarget.value })}
      data-testid="playtest-text"
    ></textarea>
  </div>
{/if}

<style>
  .panel {
    position: fixed;
    right: 0;
    left: 0;
    z-index: 50;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: calc(var(--safe-top) + var(--space-1)) var(--space-3) calc(var(--safe-bottom) + var(--space-2));
    background: var(--parchment);
  }
  header,
  .tools {
    display: flex;
    flex: none;
    justify-content: space-between;
    gap: var(--space-2);
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .typing .tools {
    display: none;
  }
  .stage {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-height: 0;
    container-type: size;
  }
  .picture {
    position: relative;
    width: min(100cqw, 100cqh * var(--shape));
    aspect-ratio: var(--shape);
    border: 1px solid var(--line);
  }
  .picture img,
  .picture svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .picture svg {
    touch-action: none;
    cursor: crosshair;
  }
  polyline {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .picture text {
    font-family: sans-serif;
    font-weight: bold;
    text-anchor: middle;
    dominant-baseline: central;
  }
  .empty {
    border: 2px dashed var(--line);
    border-radius: var(--radius);
  }
  .empty p {
    margin: var(--space-3);
    color: var(--ink-soft);
    font-size: var(--type-md);
    text-align: center;
  }
  .tool {
    flex: 1;
    min-height: var(--tap);
    padding: 0 var(--space-1);
    border: 2px solid var(--ink);
    border-radius: var(--radius);
    background: transparent;
    color: var(--ink);
    font-family: var(--font-serif);
    font-size: var(--type-sm);
    text-align: center;
    cursor: pointer;
  }
  .tool[aria-pressed='true'] {
    background: var(--ink);
    color: var(--parchment);
  }
  .tool:disabled {
    border-style: dashed;
    opacity: 0.45;
  }
  .tool:focus-visible,
  textarea:focus-visible {
    outline: 3px solid var(--select);
    outline-offset: 2px;
  }
  /* Always one line: a pin must not move the picture under the finger. */
  .named {
    flex: none;
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--ink-soft);
    font-size: var(--type-sm);
  }
  .named span + span {
    margin-left: var(--space-2);
  }
  textarea {
    flex: none;
    width: 100%;
    padding: var(--space-2);
    border: 2px solid var(--line);
    border-radius: var(--radius);
    background: var(--parchment-dark);
    color: var(--ink);
    font: 16px/1.3 var(--font-serif);
    resize: none;
  }
</style>
