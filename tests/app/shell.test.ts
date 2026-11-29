import { describe, expect, it } from 'vitest';
import { shellMode } from '../../src/app/shell';

describe('shellMode', () => {
  it.each([
    [375, 812, 'phone', false],
    [430, 932, 'phone', false],
    [599, 800, 'phone', false],
    [600, 800, 'column', false],
    [768, 1024, 'column', false],
    [1024, 768, 'column', false],
    [1440, 900, 'column', false],
    [812, 375, 'phone', true],
  ])('%i×%i is %s (hint %s)', (w, h, mode, hint) => {
    expect(shellMode(w, h)).toEqual({ mode, hint });
  });

  it('a wide but short landscape window stays phone with the hint', () => {
    expect(shellMode(1024, 400)).toEqual({ mode: 'phone', hint: true });
  });
});
