import { expect, test } from 'vitest';
import type { StepDraw } from '../../src/app/overlay';
import { trailOf } from '../../src/app/trail';

const steps: StepDraw[] = [3, 1, 2, 0, 2, 4].map((x, index) => ({
  from: { x, y: 0 },
  label: '',
  tiles: [],
  units: [],
  order: index + 1,
  sequence: null,
  countdown: null,
  emphasis: 'normal',
}));

test('trailOf keeps last 3 fading', () => {
  const { live, fading } = trailOf(steps, 5);
  expect(live).toBe(steps[4]);
  expect(fading).toEqual(steps.slice(1, 4));
  expect(trailOf(steps, 0)).toEqual({ segments: [], live: null, fading: [] });
});

test('trail segments in step order', () => {
  const [a, b, c, d, e] = steps.map((step) => step.from);
  expect(trailOf(steps, 5).segments).toEqual([
    { from: a, to: b, age: 3 },
    { from: b, to: c, age: 2 },
    { from: c, to: d, age: 1 },
    { from: d, to: e, age: 0 },
  ]);
  expect(trailOf(steps.slice(0, 5), 6).live).toBeNull();
});
