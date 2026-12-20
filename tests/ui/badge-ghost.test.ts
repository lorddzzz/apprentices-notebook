import { render } from 'svelte/server';
import { describe, expect, test } from 'vitest';
import BadgeLayer from '../../src/ui/components/board/BadgeLayer.svelte';

/** UF-4c: a member's ghost preview shows their MemberBadge, a foe's keeps its letter. */

describe('UF-4c ghost previews', () => {
  const at = { x: 1, y: 1 };
  const layer = (ghosts: unknown[], occupied: { x: number; y: number }[] = []) =>
    render(BadgeLayer, { props: { badges: [], ghosts, occupied } as never }).body;

  test('a member ghost shows the badge and no letter text', () => {
    const body = layer([{ unit: 'm1', at, kind: 'member', def: 'draughtsman' }]);
    expect(body).toContain('data-state="ghost-member"');
    expect(body).toContain('data-hue=');
    expect(body).not.toContain('<text');
  });

  test('a swap ghost in the tile corner shows the badge too', () => {
    const body = layer([{ unit: 'm1', at, kind: 'member', def: 'draughtsman' }], [at]);
    expect(body).toContain('data-state="ghost-offset"');
    expect(body).toContain('data-hue=');
    expect(body).not.toContain('<text');
  });

  test('a foe ghost keeps its token letter', () => {
    const body = layer([{ unit: 'e1', at, kind: 'enemy', def: 'moth' }]);
    expect(body).toContain('<text');
    expect(body).not.toContain('data-hue=');
  });
});
