import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

/** UH-V: the ⋯ menu's sheet must not sit inside a positioned header wrapper (it would size to the wrapper). */

const markup = (f: string) =>
  readFileSync(join(__dirname, '../../src/ui/components', f), 'utf8').split('<style>')[0] ?? '';

describe('header menu mount', () => {
  test('HomeStrip mounts MenuSheet after its positioned wrapper, not inside it', () => {
    const m = markup('home/HomeStrip.svelte');
    expect(m).toMatch(
      /<AppHeader[^>]*menu=\{headerMenu\}[^>]*\/>\s*<\/div>\s*\{#if !menu\}<MenuSheet/,
    );
  });

  test('AtticHeader mounts MenuSheet outside .attic and hands HomeStrip the trigger state', () => {
    const m = markup('study/AtticHeader.svelte');
    const atticEnd = m.indexOf('</div>\n\n<MenuSheet');
    expect(atticEnd).toBeGreaterThan(0);
    expect(m).toContain('{menu}>');
  });

  test('AppHeader renders its own MenuSheet only without an external menu', () => {
    const m = markup('common/AppHeader.svelte');
    expect(m).toMatch(/\{#if !menu\}<MenuSheet/);
    expect(m).toContain('aria-expanded={menuOpen}');
  });
});
