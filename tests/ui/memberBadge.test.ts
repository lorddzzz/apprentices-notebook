import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import { APPRENTICES } from '$data';
import MemberBadge from '../../src/ui/components/common/MemberBadge.svelte';

/** UF-0: the shared member badge (round portrait crop, hue rim; P-f fallback without a letter). */
const draughtsman = APPRENTICES.draughtsman;

describe('MemberBadge', () => {
  test('memberBadge renders portrait with hue rim', () => {
    const { body } = render(MemberBadge, { props: { def: draughtsman, size: 22 } });
    // The shared portrait is the art, not the token.
    expect(body).toMatch(/<img[^>]*src="[^"]*draughtsman[^"]*"/);
    expect(body).not.toContain('<svg');
    // The rim and the box take the member's hue, at the requested size.
    expect(body).toContain(`var(--hue-${draughtsman.look.hue})`);
    expect(body).toContain(`data-hue="${draughtsman.look.hue}"`);
    expect(body).toMatch(/width:\s*22px/);
    expect(body).toMatch(/height:\s*22px/);
    // Decorative by default: hidden from AT and not labelled.
    expect(body).toContain('aria-hidden="true"');
    expect(body).not.toContain('role="img"');
  });

  test('labelled badges expose the name and keep the portrait alt', () => {
    const { body } = render(MemberBadge, {
      props: { def: draughtsman, size: 'ledger', label: true },
    });
    expect(body).toContain('role="img"');
    expect(body).toContain(`aria-label="${draughtsman.name}"`);
    expect(body).not.toContain('aria-hidden="true"');
    expect(body).toMatch(/width:\s*18px/);
  });

  test('falls back without letter', () => {
    // No shipped portrait for this id: the badge draws the token shape with no glyph inside.
    const bare = { ...draughtsman, id: 'no-portrait-yet' };
    const { body } = render(MemberBadge, { props: { def: bare, size: 26 } });
    expect(body).not.toContain('<img');
    expect(body).toContain('<svg');
    expect(body).toContain(`data-shape="${draughtsman.look.shape}"`);
    expect(body).toContain(`var(--hue-${draughtsman.look.hue})`);
    // The token's text node is present but empty, so no letter reaches the page.
    const texts = [...body.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map((m) =>
      (m[1] ?? '').replace(/<!--.*?-->/g, '').trim(),
    );
    expect(texts.length).toBeGreaterThan(0);
    for (const t of texts) expect(t).toBe('');
    expect(body).not.toContain(`>${draughtsman.token}<`);
  });
});
