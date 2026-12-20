import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

/** UF-7 / UF-11: the find screen and the room briefing fit the phone without scrolling (CSS as text). */

const SRC = join(__dirname, '../../src/ui');
const css = (file: string) => {
  const text = readFileSync(join(SRC, file), 'utf8');
  return text.slice(text.indexOf('<style>'));
};
/** The declarations of the rule whose selector is `selector` (first match). */
const rule = (sheet: string, selector: string) => {
  const at = sheet.indexOf(`${selector} {`);
  expect(at, `${selector} rule`).toBeGreaterThanOrEqual(0);
  return sheet.slice(at, sheet.indexOf('}', at));
};

describe('UF-7: the find screen', () => {
  const card = css('components/trip/OfferCard.svelte');
  const loot = css('screens/Loot.svelte');

  test('an offer card is short: a low baseline, art 64 px, tight padding', () => {
    expect(rule(card, '.card')).toContain('min-height: 76px');
    expect(rule(card, '.card')).toContain('padding: 6px');
    expect(rule(card, '.art')).toContain('width: 64px');
    expect(rule(card, '.art')).toContain('height: 64px');
  });

  test('the NEW tag rides the top border, so it costs no card height', () => {
    const ribbon = rule(card, '.ribbon');
    expect(ribbon).toContain('top: -7px');
    expect(ribbon).not.toMatch(/left: calc/);
  });

  test('the strip under Take is just the safe-area inset the shell pads (no extra band)', () => {
    const footer = rule(loot, 'footer');
    expect(footer).toContain('padding: var(--space-2) var(--space-3) var(--space-1)');
    expect(footer).not.toContain('14px');
  });
});

describe('UF-11: the room briefing', () => {
  const intro = css('components/trip/ThresholdIntro.svelte');

  test('nothing scrolls: the body no longer has its own scroll', () => {
    expect(rule(intro, '.body')).not.toContain('overflow');
  });

  test('the banner is short and springy: it gives way first and soaks up spare height', () => {
    const banner = rule(intro, '.banner');
    expect(banner).toContain('flex: 1 8 120px');
    expect(banner).toContain('max-height: 208px');
  });

  test('the map shrinks to the height left, never capped at a fixed 300 px', () => {
    const preview = rule(intro, '.preview');
    expect(preview).toContain('flex: 0 1 auto');
    expect(preview).toContain('min-height: 0');
    expect(preview).not.toContain('max-height');
  });

  test('no band under Enter beyond the shell inset', () => {
    const footer = rule(intro, 'footer');
    expect(footer).toContain('padding: var(--space-2) var(--space-3) var(--space-1)');
    expect(footer).not.toContain('14px');
  });
});
