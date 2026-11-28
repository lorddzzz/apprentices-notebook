import type { Screen } from './flow';
import type { Motion } from './prefs';

/**
 * Home / out transitions (UH-D6, UH-D7). Pure logic: which screen change plays a plate, how long,
 * and the one-shot "deliberate navigation" signal. A pair alone never plays: browser Forward/Back,
 * redirects and refused navigations carry no signal.
 */

export interface Transition {
  /** `out`: the door opens onto the Map. `home`: the stair up to the trip page. */
  kind: 'out' | 'home';
  /** The lamp: `low` after a wipe. */
  tone: 'full' | 'low';
  /** `plate`: the painted scene; `fade`: reduced motion's plain cross-fade. */
  mode: 'plate' | 'fade';
  ms: number;
}

export interface NavPair {
  from: Screen;
  to: Screen;
}

export interface TransitionOpts {
  reduced: boolean;
  motion: Motion;
  deliberate: boolean;
}

export const PLATE_MS = 1200;
export const FADE_MS = 300;
/** A signal older than this was never followed by a screen change (a refused or denied go). */
export const SIGNAL_TTL_MS = 1500;

const PAIRS: readonly {
  from: Screen;
  to: Screen;
  kind: Transition['kind'];
  tone: Transition['tone'];
}[] = [
  { from: 'study', to: 'map', kind: 'out', tone: 'full' },
  { from: 'cleared', to: 'tripPage', kind: 'home', tone: 'full' },
  { from: 'crossroads', to: 'tripPage', kind: 'home', tone: 'full' },
  { from: 'wiped', to: 'tripPage', kind: 'home', tone: 'low' },
];

export function transitionFor(
  prev: Screen | null,
  next: Screen,
  opts: TransitionOpts,
): Transition | null {
  if (!prev || !opts.deliberate) return null;
  const pair = PAIRS.find((p) => p.from === prev && p.to === next);
  if (!pair) return null;
  if (opts.reduced) return { kind: pair.kind, tone: pair.tone, mode: 'fade', ms: FADE_MS };
  return {
    kind: pair.kind,
    tone: pair.tone,
    mode: 'plate',
    ms: opts.motion === 'quick' ? PLATE_MS / 2 : PLATE_MS,
  };
}

// ── navIntent: the one-shot signal set by a click handler, consumed by the watcher ──

let navIntent: { pair: NavPair; at: number } | null = null;

/** Called by the Study door and the Home / Read the trip handlers just before they navigate. */
export function markNavigation(pair: NavPair, now: number = Date.now()): void {
  navIntent = { pair, at: now };
}

/** Consumes the signal (once). A stale one is dropped. */
export function takeNavigation(now: number = Date.now()): NavPair | null {
  const intent = navIntent;
  navIntent = null;
  if (!intent || now - intent.at > SIGNAL_TTL_MS) return null;
  return intent.pair;
}

// ── the watcher ──

export interface Scheduler {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

export interface TransitionControllerOpts {
  scheduler: Scheduler;
  now?: () => number;
  env: () => { reduced: boolean; motion: Motion };
  onChange: (t: Transition | null) => void;
}

/**
 * Feed it the resolved screen each time it may have changed. The first call only records it (a
 * reload or first mount plays nothing). Every later change cancels the previous plate's timer.
 */
export function createTransitionController(opts: TransitionControllerOpts) {
  const now = opts.now ?? Date.now;
  let prev: Screen | null = null;
  let timer: unknown = null;
  let playing = false;

  const stop = (): void => {
    if (timer !== null) opts.scheduler.clear(timer);
    timer = null;
    if (playing) {
      playing = false;
      opts.onChange(null);
    }
  };

  return {
    observe(screen: Screen): void {
      if (screen === prev) return;
      const before = prev;
      prev = screen;
      if (before === null) return;
      stop();
      const intent = takeNavigation(now());
      const deliberate = intent !== null && intent.from === before && intent.to === screen;
      const t = transitionFor(before, screen, { ...opts.env(), deliberate });
      if (!t) return;
      playing = true;
      opts.onChange(t);
      timer = opts.scheduler.set(() => {
        timer = null;
        stop();
      }, t.ms);
    },
    dismiss: stop,
  };
}
