/**
 * What is under a pin (BL-138, PL-6). Many pieces ignore touches, so asking the browser "what is at
 * this point" would miss them: the page's named elements are listed with their boxes when a note
 * begins, and a pin looks itself up in that list.
 */
import { UNDER_KEPT, type Under } from './note';

/** An element's box as fractions of the window, with its names. */
export interface Target extends Under {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Inside the topmost open sheet: what it covers does not count while the sheet is hit. */
  top: boolean;
}

const areaOf = (t: Target): number => t.w * t.h;
/** Art this much bigger than the smallest is the ground or a veil over it, not what was pinned. */
const GROUND = 3;

/**
 * What a pin landed on: the smallest named elements, then the art painted on top there. `targets` is
 * in page order, so the last one is on top.
 */
export function underPoint(targets: readonly Target[], x: number, y: number): Under[] {
  const hit = targets.filter((t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h);
  const reachable = hit.some((t) => t.top) ? hit.filter((t) => t.top) : hit;
  const seen = new Set<string>();
  const once = reachable.filter(({ testid, cell, label, art }) => {
    const id = JSON.stringify([testid, cell, label, art]);
    return !seen.has(id) && seen.add(id);
  });
  const bare = (t: Target): boolean => t.testid === null && t.cell === null && t.label === null;
  const arts = once.filter(bare);
  const smallest = Math.min(...arts.map(areaOf));
  const top = arts.findLast((t) => areaOf(t) <= smallest * GROUND);
  const named = once.filter((t) => !bare(t)).sort((a, b) => areaOf(a) - areaOf(b));
  return [...named.slice(0, UNDER_KEPT - (top ? 1 : 0)), ...(top ? [top] : [])].map(
    ({ testid, cell, label, art }) => ({ testid, cell, label, art }),
  );
}

const URL_IN_CSS = /url\(\s*(['"]?)(.*?)\1\s*\)/g;

/** The addresses in a CSS value such as a `background-image`. */
export function cssUrls(value: string): string[] {
  return [...value.matchAll(URL_IN_CSS)].map((m) => m[2] ?? '').filter((u) => u !== '');
}

/** The art id for an address the page uses; anything else (gradients, data images) is null. */
export function artNamer(urls: ReadonlyMap<string, string>): (url: string) => string | null {
  const byPath = new Map([...urls].map(([id, url]) => [pathOf(url), id]));
  return (url) => byPath.get(pathOf(url)) ?? null;
}

const pathOf = (url: string): string => {
  try {
    return new URL(url, 'http://page').pathname;
  } catch {
    return url;
  }
};

const PAINTED = ['background-image', 'mask-image', '-webkit-mask-image', 'border-image-source'];
const LABEL_MAX = 120;

/** Lists the named elements of the page. `root` is the game, never the logger's own layer. */
export function collectTargets(
  root: Element,
  artName: (url: string) => string | null,
  size: { width: number; height: number },
): Target[] {
  const sheets = root.querySelectorAll('[aria-modal="true"]');
  const top = sheets[sheets.length - 1] ?? null;
  const out: Target[] = [];
  for (const el of root.querySelectorAll('*')) {
    const testid = el.getAttribute('data-testid') ?? el.getAttribute('data-unit');
    const cell = el.getAttribute('data-cell-at') ?? el.getAttribute('data-at');
    const label = el.getAttribute('aria-label')?.slice(0, LABEL_MAX) ?? null;
    const art = artOf(el, artName);
    if (testid === null && cell === null && label === null && art === null) continue;
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    if (box.right < 0 || box.bottom < 0 || box.left > size.width || box.top > size.height) continue;
    out.push({
      testid,
      cell,
      label,
      art,
      x: box.left / size.width,
      y: box.top / size.height,
      w: box.width / size.width,
      h: box.height / size.height,
      top: top?.contains(el) ?? false,
    });
  }
  return out;
}

function artOf(el: Element, artName: (url: string) => string | null): string | null {
  const src = el.getAttribute('src') ?? el.getAttribute('href') ?? el.getAttribute('xlink:href');
  const direct = src === null ? null : artName(src);
  if (direct !== null) return direct;
  const style = getComputedStyle(el);
  for (const property of PAINTED) {
    const value = style.getPropertyValue(property);
    if (!value.includes('url(')) continue;
    for (const url of cssUrls(value)) {
      const name = artName(url);
      if (name !== null) return name;
    }
  }
  return null;
}
