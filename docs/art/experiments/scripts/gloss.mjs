import { parseArgs } from 'node:util';
import { loadRgba, lum, sharp } from '../../../../scripts/art/common.mjs';

const SOLID = 235;
const LONG_EDGE = 128;
const CALIBRATION = [
  ['approved', 'foes/seam', ['dummy', 'familiar', 'marginalia', 'rat', 'sentry']],
  [
    'approved',
    'units/shared',
    [
      'copyist',
      'draughtsman',
      'exile',
      'notary',
      'owner',
      'runaway',
      'stoker',
      'towelBearer',
      'tuner',
      'warden',
    ],
  ],
  ['cartographers', 'foes/cartographers', ['eraser', 'registrar', 'surveyor', 'tracer']],
];

function quantile(sorted, fraction) {
  return sorted[Math.round((sorted.length - 1) * fraction)];
}

async function normalizeFigure(path) {
  const { data, w, h } = await loadRgba(path);
  let left = w;
  let top = h;
  let right = -1;
  let bottom = -1;
  let transparent = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha < 128) transparent = true;
      if (alpha < SOLID) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  if (!transparent || right < 0) throw new Error(`${path}: expected a cutout with a solid core`);
  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .resize(LONG_EDGE, LONG_EDGE, { fit: 'inside' })
    .raw()
    .toBuffer({ resolveWithObject: true });
}

function peakScore(luma, alpha, width, height, minimumLuma) {
  const radius = 2;
  const axes = [radius, radius * width, radius * (width - 1), radius * (width + 1)];
  const peaks = [];
  let interior = 0;
  for (let y = radius; y < height - radius; y++) {
    for (let x = radius; x < width - radius; x++) {
      const i = y * width + x;
      if (alpha[i] < SOLID || axes.some((d) => alpha[i - d] < SOLID || alpha[i + d] < SOLID)) {
        continue;
      }
      interior++;
      if (luma[i] < minimumLuma) continue;
      // The peak must fall away on both sides of at least two axes.
      const drops = axes.map((d) => luma[i] - Math.max(luma[i - d], luma[i + d]));
      drops.sort((a, b) => b - a);
      if (drops[1] > 0) peaks.push(drops[1]);
    }
  }
  if (!interior) return null;
  peaks.sort((a, b) => b - a);
  const count = Math.ceil(0.03 * interior);
  return peaks.slice(0, count).reduce((total, peak) => total + peak, 0) / count;
}

async function measureGloss(path) {
  const { data, info } = await normalizeFigure(path);
  const luma = new Float32Array(info.width * info.height);
  const alpha = new Uint8Array(luma.length);
  const values = [];
  const saturation = [];
  for (let i = 0; i < luma.length; i++) {
    const offset = i * 4;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    luma[i] = lum(r, g, b);
    alpha[i] = data[offset + 3];
    if (alpha[i] < SOLID) continue;
    values.push(luma[i]);
    const max = Math.max(r, g, b);
    saturation.push((100 * (max - Math.min(r, g, b))) / Math.max(1, max));
  }
  values.sort((a, b) => a - b);
  saturation.sort((a, b) => a - b);
  if (!values.length) throw new Error(`${path}: no solid pixels at scoring size`);
  const luma99 = quantile(values, 0.99);
  const luma90 = quantile(values, 0.9);
  const saturation90 = quantile(saturation, 0.9);
  return {
    image: path,
    peak: peakScore(luma, alpha, info.width, info.height, quantile(values, 0.65)),
    luma99,
    lumaTail: luma99 - luma90,
    saturation90,
    // An in-sample cohort marker that deliberately includes palette.
    cohortIndex: luma99 - 2 * saturation90,
  };
}

const usage = `From the repo root with Sharp on NODE_PATH:
  node docs/art/experiments/scripts/gloss.mjs --calibrate
  node docs/art/experiments/scripts/gloss.mjs figure.png [figure.webp ...]
Outputs JSON Lines. Use cohortIndex for the palette-sensitive check and peak
to compare drafts of the same subject alongside visual review.`;
const { values, positionals } = parseArgs({
  options: { calibrate: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
  allowPositionals: true,
});
if (values.help) {
  console.log(usage);
  process.exit(0);
}
if (!values.calibrate && !positionals.length) throw new Error(usage);
if (values.calibrate) {
  for (const [cohort, directory, subjects] of CALIBRATION) {
    for (const subject of subjects) {
      const file = `src/assets/art/${directory}/${subject}.webp`;
      console.log(JSON.stringify({ cohort, ...(await measureGloss(file)) }));
    }
  }
}
for (const file of positionals) console.log(JSON.stringify(await measureGloss(file)));
