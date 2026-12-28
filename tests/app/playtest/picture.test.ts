import { describe, expect, test } from 'vitest';
import {
  encodeWithin,
  type FrameSource,
  mappingFor,
  type Picture,
  SharedScreen,
} from '../../../src/app/playtest/picture';
import { bytes } from './noteFixtures';

const phone = { width: 402, height: 874 };

describe('mappingFor', () => {
  test('a full-screen page and a picture of its shape match', () => {
    expect(mappingFor({ width: 1206, height: 2622 }, phone, phone)).toBe('exact');
  });
  test('a browser bar breaks the match', () => {
    expect(mappingFor({ width: 1206, height: 2622 }, { width: 402, height: 780 }, phone)).toBe(
      'none',
    );
  });
  test('a cropped or turned picture breaks it too', () => {
    expect(mappingFor({ width: 1206, height: 1800 }, phone, phone)).toBe('none');
    expect(mappingFor({ width: 2622, height: 1206 }, phone, phone)).toBe('none');
  });
});

describe('encodeWithin', () => {
  test('stops at the first file that fits', async () => {
    const tried: string[] = [];
    const out = await encodeWithin(async (scale, quality) => {
      tried.push(`${scale}/${quality}`);
      return new Uint8Array(tried.length === 3 ? 5 : 50);
    }, 10);
    expect(out).toHaveLength(5);
    expect(tried).toEqual(['1/0.85', '1/0.7', '1/0.55']);
  });
});

describe('SharedScreen', () => {
  function setup(share: 'ok' | 'refuse' | 'none' = 'ok') {
    const log: string[] = [];
    const track = Object.assign(new EventTarget(), {
      readyState: 'live',
      muted: false,
      stop() {
        this.readyState = 'ended';
        log.push('stop');
      },
    });
    /** The frame on show; `next` moves to the one made after the tap. */
    let frame = 1;
    const source: FrameSource = {
      async next() {
        frame++;
      },
      async picture(): Promise<Picture> {
        return { bytes: bytes(frame), width: 4, height: 8 };
      },
      close: () => log.push('close'),
    };
    const screen = new SharedScreen({
      share:
        share === 'none'
          ? null
          : async () => {
              log.push('ask');
              if (share === 'refuse') throw new DOMException('no', 'NotAllowedError');
              return { getVideoTracks: () => [track] } as unknown as MediaStream;
            },
      open: async () => source,
      wait: async (ms) => {
        log.push(`wait ${ms}`);
      },
    });
    return { screen, log, track };
  }

  test('asks inside the touch, before anything is awaited', () => {
    const { screen, log } = setup();
    void screen.grab();
    expect(log).toEqual(['ask']);
  });

  test('takes a frame newer than the tap, and asks only once', async () => {
    const { screen, log } = setup();
    expect(await screen.grab()).toMatchObject({ ok: true, picture: { bytes: bytes(2) } });
    expect(await screen.grab()).toMatchObject({ ok: true, picture: { bytes: bytes(3) } });
    expect(log).toEqual(['ask', 'wait 800']);
    expect(screen.sharing).toBe(true);
  });

  test('no share, a refused one and a missing one all say so', async () => {
    expect(await setup('none').screen.grab()).toEqual({ ok: false, why: 'unsupported' });
    const refused = setup('refuse').screen;
    expect(await refused.grab()).toEqual({ ok: false, why: 'refused' });
    expect(refused.sharing).toBe(false);
  });

  test('sharing stopped from the phone is asked for again', async () => {
    const { screen, log, track } = setup();
    await screen.grab();
    track.readyState = 'ended';
    track.dispatchEvent(new Event('ended'));
    expect(screen.sharing).toBe(false);
    await screen.grab();
    expect(log.filter((l) => l === 'ask')).toHaveLength(2);
  });

  test('a paused stream is replaced instead of giving an old frame', async () => {
    const { screen, log, track } = setup();
    await screen.grab();
    track.muted = true;
    await screen.grab();
    expect(log.filter((l) => l === 'ask')).toHaveLength(2);
  });
});
