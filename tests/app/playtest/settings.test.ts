import { expect, test } from 'vitest';
import { cleanKey, NO_SETTINGS, parseSettings } from '../../../src/app/playtest/key';
import { ErrorTrail, FrameMeter } from '../../../src/app/playtest/monitors';
import { createSettings } from '../../../src/app/playtest/settings.svelte';
import { memoryPrefsBackend } from '../../../src/app/prefs';
import { FAKE_KEY } from './noteFixtures';

test('only a GitHub key is taken, spaces around it aside', () => {
  expect(cleanKey(` ${FAKE_KEY}\n`)).toBe(FAKE_KEY);
  expect(cleanKey('hunter2')).toBeNull();
  expect(cleanKey(`${FAKE_KEY} and more`)).toBeNull();
});

test('settings survive a restart, and bad text is no settings', () => {
  const backend = memoryPrefsBackend();
  createSettings(backend).set({ key: FAKE_KEY, backup: true });
  expect(createSettings(backend).now).toEqual({ key: FAKE_KEY, backup: true, problem: null });
  expect(parseSettings('{')).toEqual(NO_SETTINGS);
  expect(parseSettings('null')).toEqual(NO_SETTINGS);
  expect(parseSettings('{"key":"hunter2"}').key).toBeNull();
});

test('the frame meter gives the middle and the worst gap, and forgets a sleep', () => {
  const meter = new FrameMeter();
  expect(meter.read(false)).toBeNull();
  for (const t of [0, 16, 32, 90, 106]) meter.frame(t);
  expect(meter.read(true)).toEqual({ medianMs: 16, worstMs: 58, sharing: true });
  for (const t of [9000, 9020]) meter.frame(t);
  expect(meter.read(false)).toMatchObject({ worstMs: 20 });
});

test('the error trail keeps the last twenty, shortened', () => {
  const trail = new ErrorTrail();
  for (let i = 0; i < 25; i++) trail.add(new Error(`e${i} ${'x'.repeat(900)}`), new Date(0));
  trail.add('plain text', new Date(0));
  const list = trail.list();
  expect(list).toHaveLength(20);
  expect(list[0]?.message.startsWith('Error: e6')).toBe(true);
  expect(list[0]?.message.length).toBeLessThanOrEqual(500);
  expect(list.at(-1)?.message).toBe('plain text');
});
