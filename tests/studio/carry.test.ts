import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkCarried, makeCarried } from '../../studio/carry';

test('fights in progress open as they were, and a changed board or a bad save is told apart', () => {
  const fights = makeCarried(2);
  const file = join(tmpdir(), `carry-${process.pid}.json`);
  const check = () => {
    writeFileSync(file, JSON.stringify(fights));
    return checkCarried(file);
  };
  expect(fights.length).toBeGreaterThan(20);
  expect(check()).toEqual({ fights: fights.length, same: fights.length, restart: [], lost: [] });
  const [a, b] = fights;
  if (!a || !b) throw new Error('no fights');
  a.board = 'another board';
  b.text = '{}';
  expect(check()).toMatchObject({ restart: [a.at], lost: [b.at] });
});
