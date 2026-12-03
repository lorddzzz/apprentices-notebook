import { expect, test } from 'vitest';
import { nextTab, tabScrollTarget } from '../../src/ui/components/codex/tabs';

const TABS = ['runes', 'made', 'table'] as const;

test('next page moves to the following tab and stops at the last', () => {
  expect(nextTab(TABS, 'runes')).toBe('made');
  expect(nextTab(TABS, 'made')).toBe('table');
  expect(nextTab(TABS, 'table')).toBeNull();
});

test('the tab row scrolls only when the active tab is not clear of the edges', () => {
  const view = { scroll: 100, width: 375 };
  // already inside, margin to spare: stays put
  expect(tabScrollTarget({ left: 200, width: 80 }, view)).toBe(100);
  // cropped at the right edge: brought in with the margin
  expect(tabScrollTarget({ left: 430, width: 80 }, view)).toBe(430 + 80 + 32 - 375);
  // cropped at the left edge: brought in with the margin
  expect(tabScrollTarget({ left: 110, width: 60 }, view)).toBe(78);
  // never negative
  expect(tabScrollTarget({ left: 10, width: 60 }, { scroll: 40, width: 375 })).toBe(0);
});
