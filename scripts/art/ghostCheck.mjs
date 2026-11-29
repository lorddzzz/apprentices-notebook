import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { hasTransparency, loadRgba, lum } from './common.mjs';
import { gaussianBlur } from './flattenLight.mjs';

const SIZE = 128;
const HALF = SIZE / 2;
const FRAME_CONTRAST = 0.42;
const FRAME_PROMINENCE = 2.3;
const MOTIF_CONTRAST = 1.8;
const MOTIF_FRACTION = 0.45;
const SPOT_CONTRAST = 7.0;

const mean = (field) => field.reduce((sum, v) => sum + v, 0) / field.length;
const rms = (field) => Math.sqrt(mean(field.map((v) => v ** 2)));
const difference = (a, b) => a.map((v, i) => v - b[i]);
const blur = (field, sigma) => gaussianBlur(field, SIZE, SIZE, sigma);
const wrap = (x) => (x + SIZE) % SIZE;

function projectionPeak(projection, phase, sign) {
  let at = wrap(phase - 6);
  for (let offset = -5; offset <= 6; offset++) {
    const i = wrap(phase + offset);
    if (sign * projection[i] > sign * projection[at]) at = i;
  }
  return { contrast: Math.max(0, sign * projection[at]), at };
}

function frameReport(mid) {
  const cols = new Float64Array(SIZE);
  const rows = new Float64Array(SIZE);
  for (let i = 0; i < mid.length; i++) {
    cols[i % SIZE] += mid[i] / SIZE;
    rows[Math.floor(i / SIZE)] += mid[i] / SIZE;
  }
  const colRms = rms(cols);
  const rowRms = rms(rows);
  let best;
  // The half-offset blend can leave a paired line at the tile edge or at the middle.
  for (const phase of [0, HALF]) {
    for (const sign of [1, -1]) {
      const x = projectionPeak(cols, phase, sign);
      const y = projectionPeak(rows, phase, sign);
      const contrast = Math.min(x.contrast, y.contrast);
      const prominence = Math.min(x.contrast / (colRms || 1), y.contrast / (rowRms || 1));
      const score = Math.min(contrast / FRAME_CONTRAST, prominence / FRAME_PROMINENCE);
      if (!best || score > best.score) {
        best = {
          flagged: score >= 1,
          score,
          contrast,
          prominence,
          phase,
          polarity: sign > 0 ? 'bright' : 'dark',
          x: x.at,
          y: y.at,
        };
      }
    }
  }
  return best;
}

function motifReport(coarse, fine) {
  let covariance = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      covariance += coarse[y * SIZE + x] * coarse[wrap(y + HALF) * SIZE + wrap(x + HALF)];
    }
  }
  const contrast = Math.sqrt(Math.max(0, covariance / coarse.length));
  const fraction = contrast / (rms(fine) || 1);
  return { flagged: contrast >= MOTIF_CONTRAST && fraction >= MOTIF_FRACTION, contrast, fraction };
}

function spotReport(data) {
  const chroma = [0, 2].map((channel) => {
    const field = Float64Array.from(
      { length: SIZE ** 2 },
      (_, i) => data[4 * i + channel] - data[4 * i + 1],
    );
    return difference(blur(field, 3), blur(field, 18));
  });
  const contrast = chroma[0].reduce((peak, v, i) => Math.max(peak, Math.hypot(v, chroma[1][i])), 0);
  return { flagged: contrast >= SPOT_CONTRAST, contrast };
}

/** Advisory per-tile scores in sRGB steps, calibrated on opaque 128×128 floors. */
export function ghostReport(tile) {
  const { data, w, h } = tile;
  if (w !== SIZE || h !== SIZE || hasTransparency(tile, 255)) {
    throw new Error('expected an opaque 128×128 tile');
  }
  const luma = Float64Array.from({ length: SIZE ** 2 }, (_, i) =>
    lum(data[4 * i], data[4 * i + 1], data[4 * i + 2]),
  );
  const at6 = blur(luma, 6);
  const frame = frameReport(difference(blur(luma, 3), blur(luma, 10)));
  const motif = motifReport(difference(at6, blur(luma, 18)), difference(blur(luma, 1.5), at6));
  const spot = spotReport(data);
  return { flagged: frame.flagged || motif.flagged || spot.flagged, frame, motif, spot };
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { help: { type: 'boolean' } },
  });
  const usage = 'Usage: node scripts/art/ghostCheck.mjs TILE [TILE ...]';
  if (values.help) {
    console.log(usage);
    return;
  }
  if (!positionals.length) throw new Error(usage);
  const reports = [];
  for (const file of positionals) {
    try {
      reports.push({ file, ...ghostReport(await loadRgba(file)) });
    } catch (error) {
      throw new Error(`${file}: ${error.message}`, { cause: error });
    }
  }
  console.log(JSON.stringify(reports, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error(`ghostCheck: ${error.message}`);
    process.exitCode = 1;
  }
}
