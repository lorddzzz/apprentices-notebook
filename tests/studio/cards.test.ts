import { expect, test } from 'vitest';
import { diffRooms } from '../../studio/cards';

test('rooms are matched by name, or by the same board when only the name changed', () => {
  const room = (key: string, name: string, layout: string) => ({ key, name, layout });
  const before = [
    room('seam/1/1', 'Hall', 'a'),
    room('seam/1/2', 'Cellar', 'b'),
    room('seam/1/3', 'Chute', 'c'),
    room('seam/2/1', 'Vault', 'd'),
  ];
  const d = diffRooms(before, [
    room('seam/1/1', 'Hall', 'a2'),
    room('seam/1/2', 'Slide', 'c'),
    room('seam/1/3', 'Alley', 'x'),
    room('seam/2/1', 'Vault', 'd'),
  ]);
  const names = (l: { name: string }[]) => l.map((c) => c.name);
  expect(names(d.changed.map((c) => c.after))).toEqual(['Hall']);
  expect(names(d.same.map((c) => c.after))).toEqual(['Vault', 'Slide']);
  expect(names(d.added)).toEqual(['Alley']);
  expect(names(d.removed)).toEqual(['Cellar']);
});
