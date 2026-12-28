import { expect, test } from 'vitest';
import { artNamer, cssUrls, type Target, underPoint } from '../../../src/app/playtest/targets';

const target = (
  testid: string,
  x: number,
  y: number,
  w: number,
  h: number,
  top = false,
): Target => ({
  testid,
  cell: null,
  label: null,
  art: null,
  x,
  y,
  w,
  h,
  top,
});

test('a pin names the smallest things under it first, three at most', () => {
  const page = [
    target('screen', 0, 0, 1, 1),
    target('board', 0, 0.1, 1, 0.5),
    target('rat', 0.4, 0.3, 0.1, 0.05),
    target('rat', 0.4, 0.3, 0.1, 0.05),
    target('cell', 0.38, 0.28, 0.14, 0.09),
    target('drawer', 0, 0.8, 1, 0.2),
  ];
  expect(underPoint(page, 0.45, 0.32).map((u) => u.testid)).toEqual(['rat', 'cell', 'board']);
  expect(underPoint(page, 0.5, 0.9).map((u) => u.testid)).toEqual(['drawer', 'screen']);
  expect(underPoint([], 0.5, 0.5)).toEqual([]);
});

test('a unit is named by its cell and its own art, not by the floor under it', () => {
  const art = (id: string, t: Target): Target => ({ ...t, testid: null, art: id });
  const page = [
    art('scenes/seam', target('', 0, 0, 1, 1)),
    art('tiles/floor', target('', 0.4, 0.3, 0.14, 0.07)),
    art('foes/rat', target('', 0.39, 0.28, 0.16, 0.09)),
    art('veil', target('', 0, 0, 1, 1)),
    { ...target('', 0.4, 0.3, 0.14, 0.07), testid: null, cell: '1,1', label: 'B2: rat' },
  ];
  expect(underPoint(page, 0.45, 0.33)).toEqual([
    { testid: null, cell: '1,1', label: 'B2: rat', art: null },
    { testid: null, cell: null, label: null, art: 'foes/rat' },
  ]);
});

test('what an open sheet covers is not named', () => {
  const page = [target('rat', 0.4, 0.6, 0.1, 0.05), target('sheet', 0, 0.5, 1, 0.5, true)];
  expect(underPoint(page, 0.45, 0.62).map((u) => u.testid)).toEqual(['sheet']);
});

test('art is named by its id, whatever the address looks like', () => {
  const name = artNamer(new Map([['foes/seam/rat', '/apprentices-notebook/assets/rat-Bx1.webp']]));
  expect(name('/apprentices-notebook/assets/rat-Bx1.webp')).toBe('foes/seam/rat');
  expect(name('http://localhost:5173/apprentices-notebook/assets/rat-Bx1.webp?v=2')).toBe(
    'foes/seam/rat',
  );
  expect(name('data:image/svg+xml;base64,AAAA')).toBeNull();
});

test('addresses are read out of a CSS value', () => {
  expect(cssUrls('linear-gradient(red, blue), url("/a/b.webp"), url(/c.webp)')).toEqual([
    '/a/b.webp',
    '/c.webp',
  ]);
  expect(cssUrls('none')).toEqual([]);
});
