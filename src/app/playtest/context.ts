/**
 * Reading the game for a note (BL-138, PL-6): where the player is, what a save does not hold, and a
 * freeze that lets go exactly where it took hold.
 */
import { describeLog, latticeOf, serializeLattice } from '$engine';
import type { BattleSession } from '../battle.svelte';
import type { InputMode } from '../battleInput';
import { resolveScreen } from '../flow';
import type { GameStore } from '../game.svelte';
import type { LabStore } from '../lab.svelte';
import { rememberedView } from '../latticeViewport';
import type { Motion } from '../prefs';
import type { Route } from '../routes';
import type { Monitors } from './monitors';
import {
  EVENTS_KEPT,
  type NoteContext,
  type NoteDevice,
  type NoteFight,
  type NoteLab,
  type NoteMoment,
  type NoteStudy,
} from './note';

export interface GameSources {
  game: GameStore;
  lab: LabStore;
  route: Route;
  params: URLSearchParams;
}

function inputName(mode: InputMode): string {
  return mode.kind === 'aim' ? `aim ${mode.spell}` : mode.kind;
}

export function momentOf(session: BattleSession): NoteMoment {
  const { steps, index } = session.playback;
  // A step without a number belongs to the numbered one before it; 0 is before the first.
  const shown = steps.slice(0, index + 1).findLast((step) => step.n !== undefined);
  return {
    playbackStep: session.playback.playing ? (shown?.n ?? 0) : null,
    selected: session.selected,
    input: inputName(session.input),
    peek: session.peek,
  };
}

/** The parts of a note that come from the game's own state. */
export function readGame(
  from: GameSources,
): Pick<NoteContext, 'fight' | 'study' | 'lab' | 'save' | 'events'> & { resolved: string } {
  const { game, lab } = from;
  const { trip } = game.save;
  const resolved = resolveScreen(
    from.route,
    trip,
    game.wipe,
    game.save.lastTrip,
    game.save.profile,
  ).screen;
  const session = resolved === 'lab' ? lab.session : resolved === 'battle' ? game.battle : null;
  let fight: NoteFight | null = null;
  if (resolved === 'battle' && trip && session) {
    fight = {
      district: trip.district,
      encounter: trip.encounter,
      seed: trip.seed,
      actionCount: trip.actions.length,
      ...momentOf(session),
    };
  }
  return {
    resolved,
    fight,
    study: resolved === 'study' ? readStudy(game) : null,
    lab: resolved === 'lab' && session ? readLab(lab, session) : null,
    save: game.exportText(),
    events: session ? describeLog(session.log).slice(-EVENTS_KEPT) : [],
  };
}

function readStudy(game: GameStore): NoteStudy {
  const { member, tool } = game;
  const view = rememberedView(game.latticeSessionKey());
  const lattice = game.inDoorway ? latticeOf(game.studyProfile, member) : null;
  return {
    member,
    tool: Object.values(tool)
      .filter((part) => typeof part === 'string')
      .join(' '),
    zoom: view ? { mode: view.mode, pitch: view.pitch, x: view.anchor.x, y: view.anchor.y } : null,
    unsavedLattice: lattice ? serializeLattice(lattice) : null,
  };
}

function readLab(lab: LabStore, session: BattleSession): NoteLab {
  const notCarried = [...lab.variantsOn].map((id) => `variant ${id}`);
  if (lab.kitsChanged > 0) notCarried.push(`${lab.kitsChanged} changed kits`);
  return {
    mode: lab.mode,
    scenario: JSON.parse(JSON.stringify(lab.exportScenario())),
    notCarried,
    ...momentOf(session),
  };
}

export interface PageSources extends GameSources {
  root: Element;
  win: Window;
  build: string;
  motion: Motion;
  monitors: Monitors;
  sharing: boolean;
}

/** `Version/27.2` in the browser's own description; null in other browsers. */
export function safariVersion(userAgent: string): string | null {
  return /Version\/([\d.]+).*Safari/.exec(userAgent)?.[1] ?? null;
}

function readDevice(win: Window, motion: Motion): NoteDevice {
  return {
    width: win.innerWidth,
    height: win.innerHeight,
    dpr: win.devicePixelRatio,
    safari: safariVersion(win.navigator.userAgent),
    installed: win.matchMedia('(display-mode: standalone)').matches,
    motion,
    reducedMotion: win.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

function readScroll(root: Element): Record<string, number> {
  const out: Record<string, number> = {};
  for (const el of root.querySelectorAll('*')) {
    if (el.scrollTop <= 0) continue;
    const name = el.getAttribute('data-testid') ?? el.classList[0] ?? el.tagName.toLowerCase();
    out[name] = Math.round(el.scrollTop);
  }
  return out;
}

export function readContext(from: PageSources): NoteContext {
  const { resolved, ...state } = readGame(from);
  return {
    build: from.build,
    screen: {
      route: from.route,
      params: Object.fromEntries(from.params),
      resolved,
      sheets: Array.from(
        from.root.querySelectorAll('[role="dialog"]'),
        (el) => el.getAttribute('aria-label') ?? '',
      ),
      scroll: readScroll(from.root),
    },
    device: readDevice(from.win, from.motion),
    ...state,
    errors: from.monitors.errors.list(),
    frames: from.monitors.frames.read(from.sharing),
  };
}

/** Stops the fight's playback and every running animation; the returned function lets them go on. */
export function freezeGame(game: GameStore, lab: LabStore, doc: Document): () => void {
  const playbacks = [game.battle, lab.session].flatMap((s) => (s ? [s.playback] : []));
  for (const playback of playbacks) playback.pause();
  const moving = doc.getAnimations().filter((a) => a.playState === 'running');
  for (const animation of moving) animation.pause();
  return () => {
    for (const playback of playbacks) playback.resume();
    // An animation whose element has left the page has nothing to go on with.
    for (const animation of moving) if (animation.playState === 'paused') animation.play();
  };
}
