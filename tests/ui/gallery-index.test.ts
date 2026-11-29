import { expect, test } from 'vitest';
import { fixtureIds } from '../../src/app/dev/fixtures';
import { districtReviewRows } from '../../src/ui/screens/galleryDistricts';
import { fixtureIndex } from '../../src/ui/screens/galleryFixtures';

test('the Gallery index links every fixture once', async () => {
  const rows = await fixtureIndex();
  expect(rows.map((r) => r.id)).toEqual(fixtureIds());
  for (const r of rows) expect(r.href).toBe(`#/fixture?name=${encodeURIComponent(r.id)}`);
});

test('every district review row has colour, greyscale and zero-art links', () => {
  for (const r of districtReviewRows()) {
    expect(r.href).not.toContain('grey=1');
    expect(r.hrefGrey).toContain('grey=1');
    expect(r.hrefZeroArt).toContain('zeroArt=1');
  }
});
