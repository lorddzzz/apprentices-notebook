/**
 * What the logger keeps while the game runs (BL-138, PL-6): the last errors and how smoothly the last
 * ten seconds were drawn. Runs only once a key is set.
 */
import { ERRORS_KEPT, type NoteError, type NoteFrames } from './note';

export const FRAMES_MS = 10_000;
/** A longer gap is the phone sleeping or the app hidden, not a slow frame. */
const GAP_MS = 1000;
const MESSAGE_MAX = 500;

export class ErrorTrail {
  private readonly kept: NoteError[] = [];

  add(reason: unknown, at: Date): void {
    const text =
      reason instanceof Error ? `${reason.name}: ${reason.message}\n${reason.stack ?? ''}` : reason;
    this.kept.push({ at: at.toISOString(), message: String(text).trim().slice(0, MESSAGE_MAX) });
    if (this.kept.length > ERRORS_KEPT) this.kept.shift();
  }

  list(): NoteError[] {
    return [...this.kept];
  }
}

export class FrameMeter {
  private readonly times: number[] = [];

  /** `t` in ms, one call for each frame drawn. */
  frame(t: number): void {
    const last = this.times.at(-1);
    if (last !== undefined && t - last > GAP_MS) this.times.length = 0;
    this.times.push(t);
    let old = 0;
    while ((this.times[old] ?? t) < t - FRAMES_MS) old++;
    if (old > 0) this.times.splice(0, old);
  }

  read(sharing: boolean): NoteFrames | null {
    const gaps = this.times.slice(1).map((t, i) => t - (this.times[i] ?? t));
    if (gaps.length === 0) return null;
    gaps.sort((a, b) => a - b);
    const tenth = (n: number): number => Math.round(n * 10) / 10;
    return {
      medianMs: tenth(gaps[Math.floor(gaps.length / 2)] ?? 0),
      worstMs: tenth(gaps.at(-1) ?? 0),
      sharing,
    };
  }
}

export interface Monitors {
  errors: ErrorTrail;
  frames: FrameMeter;
  stop(): void;
}

export function startMonitors(win: Window): Monitors {
  const errors = new ErrorTrail();
  const frames = new FrameMeter();
  const onError = (e: ErrorEvent): void => errors.add(e.error ?? e.message, new Date());
  const onRejection = (e: PromiseRejectionEvent): void => errors.add(e.reason, new Date());
  let handle = 0;
  const tick = (t: number): void => {
    frames.frame(t);
    handle = win.requestAnimationFrame(tick);
  };
  win.addEventListener('error', onError);
  win.addEventListener('unhandledrejection', onRejection);
  handle = win.requestAnimationFrame(tick);
  return {
    errors,
    frames,
    stop() {
      win.removeEventListener('error', onError);
      win.removeEventListener('unhandledrejection', onRejection);
      win.cancelAnimationFrame(handle);
    },
  };
}
