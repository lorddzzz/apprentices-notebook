import { type Coord, sameCoord } from '$engine';
import type { StepDraw } from './overlay';

interface Segment {
  from: Coord;
  to: Coord;
  age: number;
}

/** Project anchored steps in playback order at a one-based visible ordinal. */
export function trailOf<T extends Pick<StepDraw, 'from' | 'order'>>(
  steps: readonly T[],
  current: number,
): { segments: Segment[]; live: T | null; fading: T[] } {
  const shown = steps.filter((step) => step.order <= current);
  const latest = shown.at(-1);
  const live = latest?.order === current ? latest : null;
  const fading = live ? shown.slice(-4, -1) : shown.slice(-3);
  const segments: Segment[] = [];
  for (const [index, step] of shown.entries()) {
    const prev = shown[index - 1];
    if (prev && !sameCoord(prev.from, step.from)) {
      segments.push({ from: prev.from, to: step.from, age: current - step.order });
    }
  }
  return { segments, live, fading };
}
