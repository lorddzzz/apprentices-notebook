import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp, { type Sharp } from 'sharp';
import { afterEach, beforeEach, expect, test } from 'vitest';

const scriptDir = fileURLToPath(new URL('../../scripts/art/', import.meta.url));
let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'art-pipeline-'));
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

function image(size: number, sample: (x: number, y: number, c: number) => number) {
  const data = Buffer.alloc(size ** 2 * 3);
  for (let i = 0; i < data.length; i++) {
    const pixel = Math.floor(i / 3);
    data[i] = Math.round(sample(pixel % size, Math.floor(pixel / size), i % 3));
  }
  return sharp(data, { raw: { width: size, height: size, channels: 3 } });
}

async function sheetTile(name: string, tile: Sharp) {
  const id = `tiles/test/${name}`;
  const sidecar = join(root, 'art-src', `${id}.json`);
  const webp = join(root, 'src/assets/art', `${id}.webp`);
  await mkdir(dirname(sidecar), { recursive: true });
  await mkdir(dirname(webp), { recursive: true });
  await writeFile(sidecar, JSON.stringify({ role: 'tile-opaque', pack: 'test' }));
  await tile.webp({ lossless: true }).toFile(webp);
}

test('sheet warns about ghosts on decoded floor variants and still produces a passing sheet', async () => {
  const spot = image(128, (x, y, c) => {
    const distance = (x - 33) ** 2 + (y - 40) ** 2;
    const strength = distance < 30 ** 2 ? Math.exp(-distance / 128) : 0;
    return 110 + (c === 0 ? 32 : c === 1 ? -8 : -16) * strength;
  });
  await sheetTile('floor-a', spot.clone());
  await sheetTile(
    'floor-b',
    image(128, () => 110),
  );
  await sheetTile('blank', spot.clone());
  await sheetTile(
    'quay',
    image(64, () => 110),
  );

  const out = join(root, 'sheet.png');
  const result = spawnSync(
    process.execPath,
    [join(scriptDir, 'sheet.mjs'), 'test', '--root', root, '--out', out],
    { encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain('PASS board repeat check tiles/test/floor');
  expect(result.stdout).toContain('PASS mixed-neighbour check tiles/test/floor');
  expect(result.stderr.trim().split('\n')).toEqual([
    'WARN ghost check tiles/test/floor-a: colour spot',
    'WARN ghost check tiles/test/quay: skipped (expected an opaque 128×128 tile)',
  ]);
  expect((await sharp(out).metadata()).format).toBe('png');
});

test('processor flattens on request between resize and seam blending', async () => {
  const source = join(root, 'source.png');
  const resized = join(root, 'resized.png');
  const flattened = join(root, 'flattened.png');
  const edge = join(root, 'edge.png');
  const lit = image(256, (x, y, c) => {
    const glow = Math.exp(-((x - 54) ** 2 + (y - 136) ** 2) / 1600);
    return 100 + (60 - 14 * c) * glow + 6 * Math.cos((Math.PI * y) / 8);
  });
  await lit.clone().png().toFile(source);
  await lit.resize(128, 128, { kernel: 'lanczos3' }).png().toFile(resized);
  await image(128, () => 100)
    .png()
    .toFile(edge);
  execFileSync(process.execPath, [join(scriptDir, 'flattenLight.mjs'), resized, flattened]);

  function processTile(input: string, name: string, ...args: string[]) {
    execFileSync(process.execPath, [
      join(scriptDir, 'process.mjs'),
      input,
      name,
      '--scratch',
      '--root',
      root,
      '--role',
      'tile-opaque',
      '--size',
      '128x128',
      '--edge-from',
      edge,
      ...args,
    ]);
    return readFile(join(root, 'art-src/anchors', `${name}.webp`));
  }

  const staged = await processTile(flattened, 'staged');
  const optIn = await processTile(source, 'opt-in', '--flatten-light');
  const normal = await processTile(source, 'default');
  const unflattened = await processTile(resized, 'unflattened');

  expect(optIn.equals(staged)).toBe(true);
  expect(normal.equals(unflattened)).toBe(true);
  expect(optIn.equals(normal)).toBe(false);
  const sidecar = JSON.parse(await readFile(join(root, 'art-src/anchors/opt-in.json'), 'utf8'));
  expect(sidecar.process).toMatchObject({ flattenLight: true });
});
