import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import { ENEMIES } from '$data';
import { paletteOf } from '../../src/app/lab';
import SubjectSwatches from '../../src/ui/components/bench/SubjectSwatches.svelte';
import { swatchMeaning } from '../../src/ui/components/bench/swatchLegend';

/** DR2-K1: the Bench swatch legend reads existing data only. */

test('a foe swatch means its blurb, a compound its Codex line, a caster its trade', () => {
  expect(swatchMeaning(ENEMIES.rat.token)).toBe(ENEMIES.rat.blurb);
  expect(swatchMeaning('{stain}')).toBe('Marks any unit that ends its move on it.');
  expect(swatchMeaning('D')).toBe('Draughtsman');
});

test('the training dummy and plain tile states have a name but no invented meaning', () => {
  expect(swatchMeaning(ENEMIES.dummy.token)).toBeNull();
  for (const item of ['o', 'i', '~', '*', '=', '_', 'l', '@', '.']) {
    expect(swatchMeaning(item), item).toBeNull();
  }
});

test('the legend names the selected swatch and every swatch keeps its aria-label', () => {
  const entries = paletteOf(undefined, 'all').filter((e) =>
    ['D', 'o', '{stain}', '.'].includes(e.item),
  );
  const { body } = render(SubjectSwatches, {
    props: { selected: 'o', onselect: () => {}, entries },
  });
  expect(body).toMatch(
    /data-testid="swatch-legend"[^>]*>(<!--.*?-->)?<span class="legend-name[^>]*>Oil slick<\/span>/,
  );
  for (const e of entries) expect(body).toContain(`aria-label="${e.name}"`);
  expect(body).not.toContain('role="tooltip"');
});
