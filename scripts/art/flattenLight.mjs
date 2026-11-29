import { writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { hasTransparency, loadRgba, lum, sharp } from './common.mjs';

function blurAxis(source, length, lines, stride, lineStride, sigma, wrap) {
  const radius = Math.ceil(3 * sigma);
  const weights = Float64Array.from({ length: 2 * radius + 1 }, (_, k) =>
    Math.exp(-0.5 * ((k - radius) / sigma) ** 2),
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const offsets = Array.from({ length }, (_, x) =>
    Int32Array.from(weights, (_, k) => {
      const sample = x + k - radius;
      const at = wrap
        ? ((sample % length) + length) % length
        : Math.max(0, Math.min(length - 1, sample));
      return at * stride;
    }),
  );
  const result = new Float64Array(source.length);
  for (let line = 0; line < lines; line++) {
    const start = line * lineStride;
    for (let x = 0; x < length; x++) {
      let value = 0;
      for (let k = 0; k < weights.length; k++) {
        value += weights[k] * source[start + offsets[x][k]];
      }
      result[start + x * stride] = value / total;
    }
  }
  return result;
}

/** Separable Gaussian on floating-point samples. Default to a periodic floor tile. */
export function gaussianBlur(source, w, h, sigma, { wrapX = true, wrapY = true } = {}) {
  const horizontal = blurAxis(source, w, h, 1, w, sigma, wrapX);
  return blurAxis(horizontal, h, w, w, 1, sigma, wrapY);
}

function kerbMask(w, h, side, band) {
  const vertical = side === 'left' || side === 'right';
  const far = side === 'right' || side === 'bottom';
  const length = vertical ? w : h;
  if (
    !['left', 'right', 'top', 'bottom'].includes(side) ||
    !Number.isInteger(band) ||
    band < 1 ||
    band >= length
  ) {
    throw new Error('--kerb must be left|right|top|bottom,pixels with a band inside the tile');
  }
  return {
    mask: Float64Array.from({ length: w * h }, (_, i) => {
      const at = vertical ? i % w : Math.floor(i / w);
      return Number(far ? at >= length - band : at < band);
    }),
    wrapX: !vertical,
    wrapY: vertical,
  };
}

function inkMask(w, h, [left, top, width, height, radius]) {
  if (
    ![left, top, width, height, radius].every(Number.isInteger) ||
    left < 0 ||
    top < 0 ||
    left + width > w ||
    top + height > h ||
    width < 1 ||
    height < 1 ||
    radius < 0 ||
    radius * 2 > Math.min(width, height)
  ) {
    throw new Error('--ink-box must define a rounded rectangle inside the tile');
  }
  // The highlight can be as bright as the paper. Use the shape to identify the two materials.
  const mask = Float64Array.from({ length: w * h }, (_, i) => {
    const x = (i % w) + 0.5;
    const y = Math.floor(i / w) + 0.5;
    const dx = Math.max(left + radius - x, x - (left + width - radius), 0);
    const dy = Math.max(top + radius - y, y - (top + height - radius), 0);
    return Number(dx ** 2 + dy ** 2 <= radius ** 2);
  });
  if (!mask.includes(0) || !mask.includes(1)) {
    throw new Error('--ink-box must leave some background');
  }
  return { mask, wrapX: false, wrapY: false };
}

const lumaAt = ([r, g, b], i) => lum(r[i], g[i], b[i]);
const byte = (v) => Math.round(Math.max(0, Math.min(255, v)));

function flattenRegion(planes, result, blur, mask, tameGlow) {
  // Blurring colour and coverage separately keeps the other material out of the baseline.
  const coverage = mask && blur(mask);
  const count = mask ? mask.reduce((sum, bit) => sum + bit, 0) : planes[0].length;
  const means = [];
  const baselines = planes.map((samples) => {
    const baseline = mask ? blur(samples.map((v, i) => v * mask[i])) : blur(samples);
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
      if (mask && !mask[i]) continue;
      if (coverage) baseline[i] /= coverage[i];
      sum += baseline[i];
    }
    means.push(sum / count);
    return baseline;
  });

  const meanLuma = lum(...means);
  const removed = [0, 0, 0];
  for (let i = 0; i < planes[0].length; i++) {
    if (mask && !mask[i]) continue;
    let trim = 0;
    if (tameGlow) {
      const localLuma = lumaAt(baselines, i);
      const residualLuma = lumaAt(planes, i) - localLuma;
      // Fade bright brush marks inside a broad highlight while leaving ordinary grain intact.
      const glow = Math.max(0, Math.min(1, (localLuma - meanLuma - 5) / 8));
      if (residualLuma > 5) trim = 0.9 * glow * (1 - 5 / residualLuma);
    }
    for (let c = 0; c < 3; c++) {
      const residual = planes[c][i] - baselines[c][i];
      removed[c] += residual * trim;
      baselines[c][i] = residual * (1 - trim) + means[c];
    }
  }
  for (let i = 0; i < planes[0].length; i++) {
    if (mask && !mask[i]) continue;
    for (let c = 0; c < 3; c++) {
      result[4 * i + c] = byte(baselines[c][i] + removed[c] / count);
    }
  }
}

/** Subtract the local RGB baseline and restore its mean within each material. */
export function flattenLight(
  { data, w, h },
  { sigma = Math.min(w, h) * (12 / 128), kerb, inkBox, clamp = false, tameGlow = false } = {},
) {
  if (!Number.isFinite(sigma) || sigma <= 0 || sigma > Math.min(w, h)) {
    throw new Error('sigma must be positive and at most the shorter image dimension');
  }
  if (kerb && inkBox) {
    throw new Error('choose one of --kerb and --ink-box');
  }
  const region = kerb ? kerbMask(w, h, ...kerb) : inkBox ? inkMask(w, h, inkBox) : {};
  const edges = clamp ? { wrapX: false, wrapY: false } : region;
  const blur = (values) => gaussianBlur(values, w, h, sigma, edges);
  const planes = [0, 1, 2].map((c) =>
    Float64Array.from({ length: w * h }, (_, i) => data[4 * i + c]),
  );
  const masks = region.mask ? [region.mask, region.mask.map((v) => 1 - v)] : [null];
  const result = Buffer.from(data);
  for (const mask of masks) {
    flattenRegion(planes, result, blur, mask, tameGlow);
  }
  return { data: result, w, h };
}

const usage =
  'Usage: node scripts/art/flattenLight.mjs INPUT OUTPUT.png [--sigma PX] [--clamp] [--tame-glow]\n' +
  '       [--kerb SIDE,PX | --ink-box LEFT,TOP,WIDTH,HEIGHT,RADIUS]';

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean' },
      sigma: { type: 'string' },
      clamp: { type: 'boolean' },
      'tame-glow': { type: 'boolean' },
      kerb: { type: 'string' },
      'ink-box': { type: 'string' },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }
  const [input, output] = positionals;
  if (positionals.length !== 2 || extname(output).toLowerCase() !== '.png') throw new Error(usage);
  const source = await loadRgba(input);
  if (hasTransparency(source, 255)) throw new Error('input must be opaque');
  let kerb;
  if (values.kerb !== undefined) {
    const [side, px, ...extra] = values.kerb.split(',');
    if (!px || extra.length) throw new Error('--kerb accepts a side and band width');
    kerb = [side, Number(px)];
  }
  const box = values['ink-box']?.split(',');
  if (box && (box.length !== 5 || box.some((v) => !v.trim()))) throw new Error(usage);
  const { data, w, h } = flattenLight(source, {
    sigma: values.sigma === undefined ? undefined : Number(values.sigma),
    clamp: values.clamp,
    tameGlow: values['tame-glow'],
    kerb,
    inkBox: box?.map(Number),
  });
  const png = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .removeAlpha()
    .png()
    .toBuffer();
  await writeFile(output, png, { flag: 'wx' });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error(`flattenLight: ${error.message}`);
    process.exitCode = 1;
  }
}
