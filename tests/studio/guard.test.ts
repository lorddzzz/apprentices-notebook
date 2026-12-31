import { expect, test } from 'vitest';
import { guard, readDiff } from '../../studio/guard';

const change = (path: string, plus: string[] = [], minus: string[] = [], how = 'M') => ({
  path,
  how,
  plus,
  minus,
});

test('an ordinary change passes', () => {
  expect(
    guard([change('src/data/x.ts', ['a']), change('tests/data/x.test.ts', ["test('b'"], [], 'A')]),
  ).toEqual({ stop: [], tell: [] });
});

test('an empty night is stopped', () => {
  expect(guard([]).stop).toHaveLength(1);
});

test.each([
  'studio/judge.ts',
  'tests/studio/judge.test.ts',
  '.github/workflows/deploy.yml',
  'package.json',
  'vite.config.ts',
  'somewhere.txt',
])('%s is off limits', (path) => {
  expect(guard([change(path, ['x'])]).stop).toHaveLength(1);
});

test('switching off, deleting or thinning out tests is stopped', () => {
  expect(guard([change('tests/a.test.ts', ["test.skip('x', () => {})"])]).stop).toHaveLength(1);
  expect(guard([change('tests/a.test.ts', [], ["test('x', () => {"])]).stop).toHaveLength(1);
  expect(guard([change('tests/a.test.ts', [], ['x'], 'D')]).stop).toHaveLength(1);
});

test('edits to old tests and recordings are allowed but told', () => {
  const g = guard([
    change('tests/a.test.ts', ['expect(4)'], ['expect(3)']),
    change('tests/fixtures/trip.json', ['1'], ['2']),
  ]);
  expect(g.stop).toEqual([]);
  expect(g.tell).toHaveLength(2);
});

test('a change to shared game code is told', () => {
  expect(guard([change('src/engine/trip/place.ts', ['a'])])).toMatchObject({
    stop: [],
    tell: [expect.stringContaining('place.ts')],
  });
});

test('reads git output', () => {
  const [a, b] = readDiff(
    'M\tsrc/a.ts\nD\ttests/b.test.ts\n',
    'diff --git a/src/a.ts b/src/a.ts\n--- a/src/a.ts\n+++ b/src/a.ts\n@@ -1 +1 @@\n-old\n+new\ndiff --git a/tests/b.test.ts b/tests/b.test.ts\n-gone\n',
  );
  expect(a).toEqual({ path: 'src/a.ts', how: 'M', plus: ['new'], minus: ['old'] });
  expect(b).toMatchObject({ how: 'D', minus: ['gone'] });
});
