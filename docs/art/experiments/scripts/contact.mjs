import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { loadRgba, sha256 } from '../../../../scripts/art/common.mjs';

const SOLID = 128;

function largestIsland(data, width, height) {
  const count = width * height;
  const marks = new Int32Array(count);
  const queue = new Int32Array(count);
  let largest = 0;
  let largestSize = 0;
  let label = 0;
  for (let start = 0; start < count; start++) {
    if (marks[start] || data[start * 4 + 3] < SOLID) continue;
    label++;
    let end = 1;
    queue[0] = start;
    marks[start] = label;
    for (let head = 0; head < end; head++) {
      const i = queue[head];
      const x = i % width;
      const neighbors = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width];
      for (const j of neighbors) {
        if (j < 0 || j >= count || marks[j] || data[j * 4 + 3] < SOLID) continue;
        queue[end++] = j;
        marks[j] = label;
      }
    }
    if (end > largestSize) {
      largest = label;
      largestSize = end;
    }
  }
  if (!largest || largestSize === count) throw new Error('Expected a cutout with a solid core');
  return { marks, largest };
}

function rowRuns(data, width, height) {
  const { marks, largest } = largestIsland(data, width, height);
  const rows = Array.from({ length: height }, () => []);
  for (let y = 0; y < height; y++) {
    let start = -1;
    for (let x = 0; x <= width; x++) {
      if (x < width && marks[y * width + x] === largest) {
        if (start < 0) start = x;
      } else if (start >= 0) {
        rows[y].push([start, x - 1]);
        start = -1;
      }
    }
  }
  return rows;
}

function estimate({ data, w, h }) {
  const rows = rowRuns(data, w, h);
  const top = rows.findIndex((row) => row.length);
  const bottom = rows.findLastIndex((row) => row.length);
  const span = bottom - top + 1;
  const lowerStart = top + Math.floor(span * 0.65);
  const body = rows.slice(top + Math.floor(span * 0.25), lowerStart + 1);
  const widthOf = ([left, right]) => right - left + 1;
  const widths = body.map((row) => row.reduce((n, run) => n + widthOf(run), 0));
  widths.sort((a, b) => a - b);
  const typicalWidth = widths[Math.floor(widths.length / 2)];
  const minSupport = Math.max(2, Math.ceil(0.1 * typicalWidth));
  const lower = rows
    .slice(lowerStart)
    .map((row) => row.filter((run) => widthOf(run) >= minSupport));
  const lowest = lower.findLastIndex((row) => row.length);
  if (lowest < 0) throw new Error('No supported ground row');
  const y = lowerStart + lowest;
  const feetBand = Math.max(1, Math.round(span * 0.055));
  const feet = lower.slice(Math.max(0, lowest - feetBand + 1), lowest + 1).flat();
  const mass = feet.reduce((sum, run) => sum + widthOf(run), 0);
  const x = Math.round(
    feet.reduce((sum, run) => sum + ((run[0] + run[1]) / 2) * widthOf(run), 0) / mass,
  );

  const all = rows.flat();
  const left = all.reduce((lo, run) => Math.min(lo, run[0]), w);
  const right = all.reduce((hi, run) => Math.max(hi, run[1]), -1);
  const center = (left + right) / 2;
  const headHalfWidth = (right - left + 1) * 0.35;
  const head = rows.findIndex((row) =>
    row.some(
      ([a, b]) =>
        Math.min(b, center + headHalfWidth) - Math.max(a, center - headHalfWidth) + 1 >=
        Math.max(2, Math.ceil(minSupport / 4)),
    ),
  );
  if (head < 0 || head >= y) throw new Error('No supported body height');
  return { groundContact: [x, y], bodyHeight: y - head };
}

const usage = `From the repo root with Sharp on NODE_PATH:
  node docs/art/experiments/scripts/contact.mjs source.png [--sidecar art-src/<art-id>.json]
Outputs a contact and body height in source pixels. For comparison, supply
the exact source PNG recorded in the sidecar. Confirm both estimates by eye.`;
const { values, positionals } = parseArgs({
  options: { sidecar: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
  allowPositionals: true,
});
if (values.help) {
  console.log(usage);
  process.exit(0);
}
if (positionals.length !== 1) throw new Error(usage);

const [input] = positionals;
const rgba = await loadRgba(input);
const result = { image: input, ...estimate(rgba) };
if (values.sidecar) {
  const sidecar = JSON.parse(readFileSync(values.sidecar, 'utf8'));
  const hash = sha256(readFileSync(input));
  const manual = sidecar.process?.figure;
  if (hash !== sidecar.process?.source?.sha256) {
    throw new Error('Sidecar comparison requires the exact source and recorded figure coordinates');
  }
  if (
    !point(manual?.groundContact) ||
    !point(sidecar.groundContact) ||
    !positive(manual.bodyHeight) ||
    !positive(manual.drawHeight)
  ) {
    throw new Error('Sidecar lacks valid source contact, canvas contact, or figure heights');
  }
  const delta = result.groundContact.map((v, i) => v - manual.groundContact[i]);
  const distance = Math.hypot(...delta);
  const scale = manual.drawHeight / manual.bodyHeight;
  result.manual = manual.groundContact;
  result.manualHeight = manual.bodyHeight;
  result.delta = delta;
  result.sourceError = distance;
  result.canvasTarget = sidecar.groundContact;
  result.estimatedOnCanvas = result.canvasTarget.map((v, i) => v + delta[i] * scale);
  result.canvasError = (distance * manual.drawHeight) / manual.bodyHeight;
  result.heightError = result.bodyHeight - manual.bodyHeight;
}
console.log(JSON.stringify(result));

function point(value) {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);
}

function positive(value) {
  return Number.isFinite(value) && value > 0;
}
