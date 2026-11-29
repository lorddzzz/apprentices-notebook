import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { afterAll, beforeAll, expect, test } from 'vitest';

const script = fileURLToPath(new URL('../../scripts/art/flattenLight.mjs', import.meta.url));
const size = 128;
const raw = { width: size, height: size, channels: 3 } as const;
let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'flatten-light-'));
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

function pixels(sample: (x: number, y: number, channel: number) => number) {
  const data = Buffer.alloc(size ** 2 * raw.channels);
  for (let i = 0; i < data.length; i++) {
    const pixel = Math.floor(i / raw.channels);
    data[i] = sample(pixel % size, Math.floor(pixel / size), i % raw.channels);
  }
  return data;
}

async function transform(name: string, data: Buffer, args: string[] = []) {
  const input = join(dir, `${name}-input.png`);
  const output = join(dir, `${name}-output.png`);
  await sharp(data, { raw }).png().toFile(input);
  execFileSync(process.execPath, [script, input, output, ...args]);
  return sharp(output).raw().toBuffer();
}

function channelMean(data: Buffer, channel: number) {
  let sum = 0;
  for (let i = channel; i < data.length; i += raw.channels) sum += data.readUInt8(i);
  return sum / size ** 2;
}

test('suppresses broad coloured lighting while retaining grain and channel means', async () => {
  const basis = [105, 120, 136];
  const input = pixels((x, y, c) => {
    const light = Math.round((30 - 8 * c) * Math.cos((2 * Math.PI * x) / size));
    const grain = (x + y) % 2 === 0 ? 5 : -5;
    return (basis[c] ?? 0) + light + grain;
  });
  const output = await transform('lit-floor', input);
  expect(output.length).toBe(input.length);
  const red = (data: Buffer, x: number, y = 0) => data.readUInt8((y * size + x) * 3);
  const glow = (data: Buffer) => red(data, 0) - red(data, size / 2);
  expect(glow(output)).toBeLessThan(glow(input) / 4);
  expect(red(output, 0, 0) - red(output, 0, 1)).toBe(10);
  for (const [channel, base] of basis.entries()) {
    expect(channelMean(output, channel)).toBeCloseTo(base, 1);
  }
});

test('wraps both axes so shifting a floor commutes with flattening', async () => {
  const shift = (at: number, delta: number) => (at - delta + size) % size;
  const paint = (x: number, y: number) =>
    110 +
    Math.round(
      24 * Math.cos(((x + y) / size) * 2 * Math.PI) +
        5 * Math.sin(((x + 3 * y) / size) * 16 * Math.PI),
    );
  const [a, b] = await Promise.all([
    transform('wrap', pixels(paint)),
    transform(
      'shifted',
      pixels((x, y) => paint(shift(x, 31), shift(y, 17))),
    ),
  ]);
  expect(b).toEqual(pixels((x, y, c) => a.readUInt8((shift(y, 17) * size + shift(x, 31)) * 3 + c)));
});

test('preserves the exact joint of a flat kerb', async () => {
  const step = pixels((x, _y, c) => (x < 120 ? 80 : 155) + 2 * c);
  expect(await transform('kerb', step, ['--kerb', 'right,8'])).toEqual(step);
});

test('keeps a dark ink region distinct from its pale surround', async () => {
  const tile = pixels(
    (x, y) => (x >= 20 && x < 108 ? 63 : 195) + Math.round(10 * Math.cos((2 * Math.PI * y) / size)),
  );
  const output = await transform('ink', tile, ['--ink-box', '20,0,88,128,0']);
  const sample = (x: number, y: number) => output.readUInt8((y * size + x) * 3);
  expect(sample(19, 0) - sample(20, 0)).toBe(132);
  expect(sample(60, 0) - sample(60, 64)).toBeLessThan(8);
  expect(sample(10, 0) - sample(10, 64)).toBeLessThan(8);
});

test('optionally fades bright residual marks inside a broad glow', async () => {
  const lit = pixels((x, y, c) => {
    const distance = (x - 32) ** 2 + (y - 32) ** 2;
    const broad = Math.round((34 - 6 * c) * Math.exp(-distance / 500));
    const mark = distance <= 4 ? 50 - 9 * c : 0;
    return 92 + broad + mark;
  });
  const [basic, tamed] = await Promise.all([
    transform('broad-glow', lit),
    transform('tamed-glow', lit, ['--tame-glow']),
  ]);
  const brightRed = (data: Buffer) => data.readUInt8((32 * size + 32) * 3);
  expect(brightRed(tamed)).toBeLessThan(brightRed(basic) - 20);
  expect(Math.abs(channelMean(tamed, 0) - channelMean(lit, 0))).toBeLessThan(0.1);
});
