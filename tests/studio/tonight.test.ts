import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { pick } from '../../studio/night';

const homes: string[] = [];
const home = (nights: Record<string, string>): string => {
  const dir = mkdtempSync(join(tmpdir(), 'tonight-'));
  homes.push(dir);
  for (const [id, step] of Object.entries(nights)) {
    mkdirSync(join(dir, id));
    writeFileSync(join(dir, id, 'night.json'), JSON.stringify({ id, step }));
  }
  return dir;
};
afterEach(() => {
  for (const d of homes.splice(0)) rmSync(d, { recursive: true });
});

test('no idea waiting means no night', () => {
  expect(pick(['--home', home({ '2027-01-01-old': 'done' })])).toBeNull();
});

test('a night that was cut off goes first', () => {
  const at = home({ '2027-01-01-old': 'done', '2027-01-02-cut': 'play' });
  mkdirSync(join(at, 'ideas'));
  writeFileSync(join(at, 'ideas', 'next.md'), 'An idea');
  expect(pick(['--home', at])).toBe(join(at, '2027-01-02-cut'));
});
