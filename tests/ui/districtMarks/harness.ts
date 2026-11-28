import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';

/**
 * UD-2 (Pack 0): the shared harness behind `tests/ui/districtMarks/<dir>.test.ts` (plan Proposal 3
 * and 7). Each district's own test file holds its allowlist constant; this file only scans.
 *
 * DECORATIVE marks (stamps, patterns, hands, crates) may not use a red-hue literal, `--danger`,
 * `--gold` or an `--overlay-*` fill. TACTICAL signals (a rules fact or real danger) are drawn in
 * the board's overlay group with overlay tokens and are never in an allowlist.
 */

export type Rule = 'red-hex' | 'danger' | 'gold' | 'overlay-fill';

export interface Offence {
  rule: Rule;
  match: string;
}

const ROOT = 'src/ui/districts';

/** Every .svelte and .ts file under `src/ui/districts/<dir>`, as repo-relative paths. */
export function districtFiles(dir: string): string[] {
  const out: string[] = [];
  const walk = (p: string): void => {
    for (const name of readdirSync(p).sort()) {
      const full = join(p, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(svelte|ts)$/.test(name)) out.push(full);
    }
  };
  walk(join(ROOT, dir));
  return out;
}

/** Hue (degrees) and saturation (0..1) of a #rgb or #rrggbb literal. */
export function hueSat(hex: string): { h: number; s: number } {
  const h6 = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1);
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((i) => Number.parseInt(h6.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0 };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s };
}

/** Red band of the brief: hue 340..20, saturation above 50%. */
export function isRedHex(hex: string): boolean {
  const { h, s } = hueSat(hex);
  return s > 0.5 && (h >= 340 || h <= 20);
}

/** The decorative-mark offences in one source text. */
export function scanDecorative(source: string): Offence[] {
  const out: Offence[] = [];
  for (const m of source.matchAll(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
    if (isRedHex(m[0])) out.push({ rule: 'red-hex', match: m[0] });
  }
  for (const m of source.matchAll(/var\(--danger\b[^)]*\)/g))
    out.push({ rule: 'danger', match: m[0] });
  for (const m of source.matchAll(/var\(--gold\b[^)]*\)/g)) out.push({ rule: 'gold', match: m[0] });
  for (const m of source.matchAll(
    /\b(?:fill|background(?:-color)?)\s*[:=]\s*["']?\s*var\(--overlay-[\w-]+\)/g,
  )) {
    out.push({ rule: 'overlay-fill', match: m[0] });
  }
  return out;
}

/** The rules each file of `dir` breaks (files without offences are left out). */
export function offencesOf(dir: string): Record<string, Rule[]> {
  const found: Record<string, Rule[]> = {};
  for (const file of districtFiles(dir)) {
    const rules = [
      ...new Set(scanDecorative(readFileSync(file, 'utf8')).map((o) => o.rule)),
    ].sort();
    if (rules.length) found[file.slice(ROOT.length + 1)] = rules as Rule[];
  }
  return found;
}

/** A district's allowlist: `<file relative to src/ui/districts>` → the rules it may still break. */
export type Allowlist = Readonly<Record<string, readonly Rule[]>>;

/**
 * The district's decorative files break no rule outside `allowed`, and no entry of `allowed` is
 * stale (an allowlist only shrinks). Tactical files may not be listed at all.
 */
export function expectMarksWithin(
  dir: string,
  allowed: Allowlist,
  tactical: readonly string[] = [],
): void {
  const found = offencesOf(dir);
  const extra: string[] = [];
  for (const [file, rules] of Object.entries(found)) {
    const ok = allowed[file] ?? [];
    for (const r of rules) if (!ok.includes(r)) extra.push(`${file}: ${r}`);
  }
  expect(
    extra,
    'new offences (fix them or, for an existing one, list it in this district)',
  ).toEqual([]);
  const stale: string[] = [];
  for (const [file, rules] of Object.entries(allowed)) {
    for (const r of rules) if (!(found[file] ?? []).includes(r)) stale.push(`${file}: ${r}`);
  }
  expect(stale, 'allowlisted but no longer offending: remove the entry').toEqual([]);
  for (const f of tactical)
    expect(allowed, `${f} is tactical: never allowlisted`).not.toHaveProperty(f);
}

/** The text of each top-level board group, by `data-layer` (scene, tiles, units, overlay). */
export function layerGroups(html: string): Record<string, string> {
  const marks = [...html.matchAll(/<g[^>]*\bdata-layer="(scene|tiles|units|overlay)"/g)];
  const groups: Record<string, string> = {};
  marks.forEach((m, i) => {
    groups[m[1] ?? ''] = html.slice(m.index, marks[i + 1]?.index ?? html.length);
  });
  return groups;
}

/** The rendered text that carries `marker` renders inside the overlay group and nowhere else. */
export function expectInOverlayGroup(html: string, marker: string): void {
  const groups = layerGroups(html);
  expect(groups.overlay ?? '', `${marker} in the overlay group`).toContain(marker);
  for (const [name, text] of Object.entries(groups)) {
    if (name !== 'overlay') expect(text, `${marker} not in ${name}`).not.toContain(marker);
  }
}

/** Declarations of `--overlay-*` outside a `:root` rule, over theme.css and every component's style text. */
export function overlayOverrides(): string[] {
  const found: string[] = [];
  const css = readFileSync('src/ui/theme.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = (m[1] ?? '').trim();
    if (selector !== ':root' && /(^|[\s;])--overlay-[\w-]+\s*:/.test(m[2] ?? ''))
      found.push(`theme.css ${selector}`);
  }
  const walk = (p: string): void => {
    for (const name of readdirSync(p)) {
      const full = join(p, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(svelte|css)$/.test(name) && full !== join('src/ui', 'theme.css')) {
        const text = readFileSync(full, 'utf8');
        if (/(^|[\s;{"'])--overlay-[\w-]+\s*:/m.test(text)) found.push(full);
      }
    }
  };
  walk('src/ui');
  return found;
}
