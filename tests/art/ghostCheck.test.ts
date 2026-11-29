import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { afterAll, beforeAll, expect, test } from 'vitest';

const script = fileURLToPath(new URL('../../scripts/art/ghostCheck.mjs', import.meta.url));
const size = 128;
let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'ghost-check-'));
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function tile(
  name: string,
  sample: (x: number, y: number) => readonly [number, number, number],
  width = size,
) {
  const data = Buffer.alloc(width * size * 3);
  for (let i = 0; i < width * size; i++) {
    const [r, g, b] = sample(i % width, Math.floor(i / width));
    data[3 * i] = Math.round(r);
    data[3 * i + 1] = Math.round(g);
    data[3 * i + 2] = Math.round(b);
  }
  const path = join(dir, `${name}.png`);
  await sharp(data, { raw: { width, height: size, channels: 3 } })
    .png()
    .toFile(path);
  return path;
}

const grey = (v: number) => [v, v, v] as const;
const blob = (x: number, y: number, cx: number, cy: number, sigma: number) =>
  Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * sigma ** 2));

type Report = {
  file: string;
  flagged: boolean;
  frame: { flagged: boolean; phase: number; polarity: string };
  motif: { flagged: boolean };
  spot: { flagged: boolean };
};

function report(...paths: string[]): Report[] {
  return JSON.parse(
    execFileSync(process.execPath, [script, ...paths], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }),
  );
}

test('flags same-polarity lines at edges and at the half-offset, with a successful exit', async () => {
  const edge = (x: number) => Math.min(x, size - x) <= 2;
  const center = (x: number) => Math.abs(x - size / 2) <= 2;
  const a = await tile('edge-frame', (x, y) => grey(edge(x) || edge(y) ? 140 : 120));
  const b = await tile('center-frame', (x, y) => grey(center(x) || center(y) ? 100 : 120));
  const c = await tile('single-line', (x) => grey(edge(x) ? 140 : 120));

  expect(report(a, b, c)).toMatchObject([
    { file: a, flagged: true, frame: { flagged: true, phase: 0, polarity: 'bright' } },
    { file: b, flagged: true, frame: { flagged: true, phase: 64, polarity: 'dark' } },
    { file: c, flagged: false },
  ]);
});

test('distinguishes broad half-offset motifs from fine grain and local colour spots', async () => {
  const repeated = await tile('repeated', (x, y) =>
    grey(112 + 48 * (blob(x, y, 25, 43, 10) + blob(x, y, 89, 107, 10))),
  );
  const grain = await tile('fine-grain', (x, y) => grey((x + y) % 2 === 0 ? 100 : 124));
  const spot = await tile('spot', (x, y) => {
    const strength = blob(x, y, 27, 40, 8);
    return [110 + 32 * strength, 110 - 8 * strength, 110 - 16 * strength];
  });

  expect(report(repeated, grain, spot)).toMatchObject([
    { flagged: true, motif: { flagged: true }, spot: { flagged: false } },
    { flagged: false },
    {
      flagged: true,
      frame: { flagged: false },
      motif: { flagged: false },
      spot: { flagged: true },
    },
  ]);
});

test('rejects dimensions outside the calibration instead of silently resizing', async () => {
  const input = await tile('wrong-size', () => grey(100), 64);
  expect(() => report(input)).toThrow('expected an opaque 128×128 tile');
});
