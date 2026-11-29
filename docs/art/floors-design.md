# Floors design: the owed ground tiles (Thermae, drawn page)

For the art worker (Codex Sol high, `image_gen.imagegen`, no network, host sharp via `NODE_PATH`). Work through §6 top to bottom and keep going until the queue in §5 is done. Written 2026-11-29 at main `1596238`.

Read first: [style-sheet §3 and §10](style-sheet.md), [recipes/floor-set.md](recipes/floor-set.md), [codex-probe-2026-11-28.md](codex-probe-2026-11-28.md), [ux-art-briefs.md](../plans/ux-art-briefs.md) §0 (Codex recipe) and §1 (preamble). Where this doc and the floor-set recipe disagree on `--tile`/`--edge-from`, this doc wins (§2 explains why).

## 1. What is missing

`src/assets/art/tiles/*` on main, compared with the M–T briefs, the UA plan and the program status:

| ArtId | District | Exists | Missing and why |
|---|---|---|---|
| `tiles/bathhouses/floor-b`, `-c`, `-d` | Thermae (UA-21) | `floor-a` only (Codex, wired as the Thermae floor in `src/ui/districts/bathhouses/index.ts`) | Pack N rejected two rounds of drafts (a "patterned floor draft" in a42be7e, more in dd8acfb); merged 10 of 14 (4714fa8). |
| `tiles/bathhouses/border` | Thermae (UA-21) | none | Rejected with the floors in the same pack. |
| `tiles/inkedPage/floor-a`, `-b` | Player-drawn (UA-26) | scene only (`scenes/inkedPage/fight`) | Pack S: three drafts each rejected. `floor-b` v1 was too dark. The rest showed visible square repetition in mixed boards after edge sharing, although the numeric repeat check passed (`~/art-raw-staging/inkedPage-raw/MANIFEST.md`, 0eaae37). |
| `tiles/inkedPage/floor-c`, `-d` | Player-drawn | none | Not in the Pack S brief (it lists two), but style sheet §10 requires at least four variants per ground. Required here. |
| `tiles/inkedPage/border` | Player-drawn | none | In no brief. Every other painted district has one. **Optional**: make it last, only if time remains. |

Complete, nothing owed: seam (a–e + border), canals (a–d; no border was briefed, `quay-edge` is its edge), inkQuarter, bridges, foundry, cartographers (procedural, c612558), lowerSeam (all a–d + border).

Out of scope (not floors): canals `rain-light` and `lamp-pool`, `map/city/ink-lowerSeam`, FX remainder, packs L, J, T.

Flags on shipped floors (not in this queue, report only): `tiles/cartographers/border` has a baked warm corner light, which breaks §10. `tiles/inkQuarter/floor-b` shows the ghost square from `--tile` (§2). Border orientation varies across districts: seam, bridges and inkQuarter put the edge at the top; lowerSeam and cartographers put it on the right.

## 2. Why Codex floors failed (Q, S, Thermae) and what passed

Evidence: the sidecars `art-src/tiles/*/floor-*.json`, the raw verdicts in `~/art-raw-staging/{cartographers,inkedPage}-raw/`, and a scratch test of the method in §3 (2026-11-29).

Numbers from `art:sheet` on main (7×9 board). Lattice must be ≤ 3. "Within" is the low-frequency structure per cell, i.e. how lively the floor looks:

| Set | Made by | Lattice | Within | Look |
|---|---|---|---|---|
| seam a–e (approved v2) | Codex, 1254→128, `--tile` | 0.25 | 0.38 | even but flat (BL-136) |
| bridges / foundry | Codex, near-structureless grain | 0.29 / 0.38 | 0.44 / 0.67 | flat |
| cartographers | procedural sharp script (sidecar `prompt`) | 1.43 | 2.46 | flagstones, passed |
| inkQuarter / lowerSeam / canals | Codex | 2.0 / 2.2 / 1.9 | 2.3 / 3.0 / 2.6 | structured; inkQuarter b shows a ghost square |

What went wrong:

1. **The 10× squeeze.** The whole 1254 px image is resized to 128 px. Fine paint grain averages away, so the tile reads flat. Only big shapes survive, and those repeat as motifs.
2. **`--tile` ghosts structure.** `makeSeamless` (`scripts/art/common.mjs`) cross-fades the tile with its own half-offset copy. Joints and slabs then appear doubled in a diamond ring, and the offset copy's seam lands on the centre cross near the edges. The result is a ghost square in every cell. `--edge-from` always runs `makeSeamless` first (`process.mjs`, the `tile-opaque` branch). Structureless grain hides this, which is why only flat floors passed.
3. **Mismatched frame.** Edge sharing pulls an 8 px band toward `floor-a`. When a variant's mean or contrast differs from `floor-a`, every cell gets a visible frame. This is S's "squares after edge sharing".
4. **Painted light.** Q's drafts had scene lighting and bright corners. Codex paints light unless the prompt says what to paint instead.
5. **The numbers miss what the eye sees.** The lattice check correlates 7×7 luminance bins. It misses thin frames and single repeated motifs. In the §3 test, three intermediate versions passed the numbers but visibly failed: a repeated pale blob from the skin, a flat frame of edge stones, and one stone cluster repeated in every cell.

Do not use full-tile Codex generation for these floors again: it failed three times in a row.

## 3. Method (decided): procedural structure + painted skin

- **Structure is procedural and periodic by construction.** `floors.cjs` (§9) is a sharp script kept outside the repo, extended from the cartographers sidecar script. It builds wrapped Voronoi stones or tesserae at 512 px and box-averages them 4×4 down to 128 px, which is exact and keeps the tile periodic. No `--tile` or `--edge-from` is needed, so there is no ghost square.
- **Edges are shared by construction.** For flagstones, the edge-row stones come from one shared seed, so joints continue across any pair of variants. A 4 px ring is pulled to the reference tile, with the outer pixel exact. Every variant is first set to the reference's luminance mean and contrast, so the ring cannot form a frame.
- **The image tool paints only the skin.** One call per district gives a structureless sheet of surface grain. The script high-passes it, normalises it to a fixed strength (`GRAIN`), clips it, cuts a different window per variant and makes it periodic by overlap blending. Light pools, gradients and stray shapes cannot survive that, so a skin with baked light still produces a clean tile.
- **Fallback:** the same script without the skin argument (pure procedural, as in cartographers).

Scratch result with a stand-in skin (the Seam fight scene; a real grain skin should do better): Thermae b–d with the existing a passed (lattice 2.50, within 3.9, mixed worst 8.9 against a limit of 13.5). inkedPage a–d passed (lattice 1.85, within 2.4, mixed worst 4.7 against 6.9). Both borders processed.

## 4. Rules for every tile in this queue

- 128×128, opaque, role `tile-opaque`, edges shared with the set's reference. Thermae's reference is the existing `floor-a`; inkedPage's is the new `floor-a`.
- **No baked light** (§10): no pools, bright spots, vignette, gradient, rim or shadow. Values stay even. The script enforces the same mean and contrast per variant; check it in the log line.
- **Liveliness without pools (BL-136).** It comes from three things, all finer than about 18 px at 128 (one 7×7 bin):
  - stone or tessera layout and joints;
  - a per-stone hue nudge toward the light swatch at equal luminance (`hue`);
  - painted grain (`GRAIN`).
  
  Target "within" is 1.5–4.5: below 1.5 reads flat, above about 4.5 shows motifs. Variants differ in **pattern**: seed, stone count, jitter. None of them has a single feature (crack, inlay, patch), because one feature repeats as a motif across the board.
- **Border** = the floor plus a pale kerb along the **top** 26 rows with a dark joint at its foot. Left, right and bottom edges are shared with the floor reference. The top faces off the board. Code rotates it for other sides once borders are wired.
- **What code layers on top, so the tile carries none of it.** `TileLayer.svelte` draws one floor image per cell. Over it sit:
  - shared material and state art (`tiles/shared/*`);
  - terrain;
  - vector stamps, pips and timers;
  - steam clouds;
  - units and their standard shadow;
  - reach, intent, preview and marks.
  
  The scene sits behind. Light pools are the scene's or code's job. No grid lines, cell outlines, decals or marks go in a tile.
- **In play (UX-N3).** The board hashes cell coordinates to choose from the shipped `floor-a` through `floor-d` tiles for its district. Where a `border` tile ships, perimeter cells use it with the kerb rotated outward. At corners the top and bottom edges take priority so their kerbs run continuously across the board. The kerb faces up in the source art by default. The lower Seam and Cartographers set it to face right.

## 5. Per-asset design and queue

Order: 1 → 4. One skin call per district. Script parameters are in §9 `SETS`: `[seed, stones per side, jitter]`.

| # | ArtId | Material and pattern | Value band (luma at 128 px) | Params |
|---|---|---|---|---|
| 1 | `tiles/bathhouses/floor-b` | Mosaic of irregular blue-green glass tesserae and limestone chips. Colours are sampled from `floor-a`. Larger, loose stones (about 7 px). | mean ≈ 72, sd ≈ 13 (= `floor-a`) | `[211, 18, 0.9]` |
| 1 | `tiles/bathhouses/floor-c` | Same mosaic, finer and tighter (about 6 px), the most regular setting | same | `[307, 22, 0.7]` |
| 1 | `tiles/bathhouses/floor-d` | Same mosaic, most irregular, crushed setting | same | `[401, 20, 1]` |
| 2 | `tiles/bathhouses/border` | Mosaic below a pale limestone kerb (ramp 0.7, between #5F8482 and #ACC7BE) with a dark joint | floor part = `floor-a` | `kerb [0,26,0.7]`, `[503, 20, 0.9]` |
| 3 | `tiles/inkedPage/floor-a` | Quiet pale Seam flagstones: warm grey-mauve, 8 stones per side, low joint contrast, per-stone hue toward #D9CDB5 | mean 118 (near mid #867A72, luma ≈ 125), sd 4.5 | `[11, 8, 0.8]` |
| 3 | `tiles/inkedPage/floor-b` | Same, looser layout | same | `[23, 8, 0.9]` |
| 3 | `tiles/inkedPage/floor-c` | Same, most even, near-coursed | same | `[37, 8, 0.75]` |
| 3 | `tiles/inkedPage/floor-d` | Same, most irregular | same | `[53, 8, 1]` |
| 4 | `tiles/inkedPage/border` (optional) | Flagstones below a pale kerb (ramp 0.72) | floor part = new `floor-a` | `kerb [0,26,0.72]`, `[71, 8, 0.8]` |

**Skin prompts** (`transparent_background: false`; absolute paths in your clone; save as `/tmp/floors-raw/<district>-skin.png`):

Thermae (`bathhouses-skin.png`). References: `src/assets/art/tiles/bathhouses/floor-a.webp`, `src/assets/art/scenes/bathhouses/fight.webp`, `art-src/anchors/seam/plate.approved.webp`.
```
Square material sample for a game texture, strict overhead orthographic view, filling the whole canvas edge to edge. Paint the SURFACE GRAIN ONLY of a worn bathhouse floor: blue-green glass and pale limestone dust, fine pitting, tiny chips, hairline mineral veins, soft matte gouache paint grain at one even density. No tiles, no tessera outlines, no joints, no grout lines, no shapes, no objects. Uniform brightness everywhere: no light pools, no bright spots, no dark patches, no gradient, no vignette, no shadows, no reflections. Palette #25373B #5F8482 #ACC7BE, low contrast. Image 1 is the approved Thermae floor (its material), image 2 the Thermae fight scene (its colour), image 3 the house paint finish. No text, letters, numbers, UI, frame, arrows, grid lines, watermark.
```
Player-drawn (`inkedPage-skin.png`). References: `src/assets/art/tiles/seam/floor-c.webp`, `src/assets/art/scenes/inkedPage/fight.webp`, `art-src/anchors/seam/plate.approved.webp`.
```
Square material sample for a game texture, strict overhead orthographic view, filling the whole canvas edge to edge. Paint the SURFACE GRAIN ONLY of a quiet pale stone floor that has become a drawn page: warm grey-mauve stone with fine paper-fibre tooth, faint short oblique slate laminations, soft graphite dust, matte gouache paint grain at one even density. No slabs, no stones, no joints, no lines across the image, no shapes, no objects. Uniform brightness everywhere: no light pools, no bright spots, no dark patches, no gradient, no vignette, no shadows. Palette #373239 #867A72 #D9CDB5, low contrast. Image 1 is the approved Seam floor (the material this district quiets), image 2 the drawn-district fight scene (its colour), image 3 the house paint finish. No text, letters, numbers, UI, frame, arrows, grid lines, watermark.
```

## 6. Pipeline (follow in order; budget about 90 min; keep going through the whole queue)

1. **Setup.** In your clone: create branch `art/floors` from HEAD and log the image-tool facts per §1 START. Preflight: `NODE_PATH=/Users/olivera/Repos/apprentices-notebook/node_modules node -e "require('sharp')"`. If that fails, try §0 step 2b. If both fail, stop and report. Then:
   ```sh
   mkdir -p /tmp/floors-raw/sheets /tmp/floors-root/docs/art/contact
   cp -R src art-src scripts package.json /tmp/floors-root/   # scratch root: process and sheets write here, never in the clone
   ```
   Save §9 as `/tmp/floors-raw/floors.cjs`. `export NODE_PATH=/Users/olivera/Repos/apprentices-notebook/node_modules`. Run step 3 from the clone root (the script reads `src/assets/...` relative paths) and steps 4–5 in `/tmp/floors-root`.
2. **Skin** (per district, the prompt from §5). Open the PNG at full size and reject it if it shows any joint, tile outline, object, stripe across the image or text. Leftover light is tolerated, because the high-pass removes it. Two retries at most, then go on without a skin (step 6). Save `<district>-skin.prompt.txt` and a line in `MANIFEST.md`.
3. **Generate:**
   ```sh
   node /tmp/floors-raw/floors.cjs bathhouses /tmp/floors-raw /tmp/floors-raw/bathhouses-skin.png
   node /tmp/floors-raw/floors.cjs bathhousesBorder /tmp/floors-raw /tmp/floors-raw/bathhouses-skin.png
   node /tmp/floors-raw/floors.cjs inkedPage /tmp/floors-raw /tmp/floors-raw/inkedPage-skin.png
   node /tmp/floors-raw/floors.cjs inkedPageBorder /tmp/floors-raw /tmp/floors-raw/inkedPage-skin.png   # after inkedPage (uses its -a)
   ```
   Each log line must show the target mean and sd (±1 and ±10%).
4. **Process into the scratch root.** Use **no `--tile`, no `--edge-from`**: the tiles are already seamless and edge-shared. Write one prompt file per district: `<district>.prompt.txt` holds the skin prompt, `sha256` of the skin, then `floors.cjs` verbatim with the final `SETS` values. That file is the sidecar `prompt`, as in cartographers.
   ```sh
   cd /tmp/floors-root
   node scripts/art/process.mjs /tmp/floors-raw/bathhouses-b.png tiles/bathhouses/floor-b --ship --root /tmp/floors-root \
     --role tile-opaque --size 128x128 --pack bathhouses --screen fight \
     --model "procedural sharp script + image tool skin (unexposed)" --prompt-file /tmp/floors-raw/bathhouses.prompt.txt \
     --ref src/assets/art/tiles/bathhouses/floor-a.webp --ref art-src/anchors/seam/plate.approved.webp \
     --set angle=overhead --set "light=even; scene and code carry light"
   ```
   Repeat for every asset: `-c → floor-c`, `-border → border`. The inkedPage set uses `--pack inkedPage`, `--ref src/assets/art/tiles/seam/floor-c.webp`. Append each exact command to `/tmp/floors-raw/ship.sh`, with `--root /tmp/floors-root` removed, for the shipper.
5. **Check** (§7). Everything runs in `/tmp/floors-root` with `--root /tmp/floors-root`:
   - `node --experimental-strip-types scripts/art-check.ts --root /tmp/floors-root`
   - `node scripts/art/sheet.mjs bathhouses --root /tmp/floors-root --out /tmp/floors-raw/sheets/bathhouses.png`, then the same for `inkedPage`

   Then look. If a look fails, change one knob, regenerate, reprocess and re-check, with at most six runs per set:

   | You see | Change |
   |---|---|
   | lattice FAIL, or the same cluster in many cells | other seeds first; then more stones per side, a lower `sd`, a narrower `t` |
   | thin straight lines or a flat frame along cell edges | `RING` toward 1.0 (flagstones); stones crossing edges must vary |
   | a repeated blob or streak | lower `GRAIN` (4 → 2), or reject the skin |
   | flat, dull, "within" below 1.5 | raise `sd` a little, `hue` +0.1, `GRAIN` +1 |
   | too dark or too pale against the scene | `mean` ±6 (inkedPage); never below 100 or above 130 |
   | kerb seam or a step into the floor | kerb ramp value ±0.05; the floor part must match `floor-a` |
6. **Fallback.** If a skin fails twice or still leaves a visible pattern, rerun step 3 without the skin argument (pure procedural) and record that in `MANIFEST.md`. If a set still fails after its six runs, leave it unshipped with its best attempt and numbers, and go on to the next set.
7. **Hand off.** See §8.

## 7. Acceptance (each must hold; list in the report)

1. Log line: mean and sd per variant at the target. In greyscale no variant stands out.
2. `art-check` passes in the scratch root.
3. `art:sheet <district>`: the board repeat at 7×7 **and** 7×9 PASS. Aim for lattice ≤ 2.5, cell mean spread ≤ 4, within 1.5–4.5. Mixed-neighbour PASS.
4. **Visual (decides; numbers do not suffice):** open the sheet's 7×9 boards in colour and greyscale at display size, then at 2×, then squinting. Fail on any of these:
   - a visible cell square, frame or straight line at cell edges;
   - a motif repeating in aligned cells;
   - a bright or dark spot, a pool or a gradient;
   - banding;
   - a kerb that does not run continuously across three borders side by side.
5. No text, pseudo-lettering, marks or grid at native size.
6. Thermae only: b–d sit with the existing `floor-a` without `floor-a` standing out. Do not replace `floor-a`: it is wired and shipped.

## 8. Hand-off, commit, report

- **Raws** go to `/tmp/floors-raw/` (the Codex sandbox cannot write `~/art-raw-staging`; the orchestrator copies them there):
  - skins, prompts, the per-tile PNGs (these are the **masters**, 128 px as in cartographers);
  - `floors.cjs`, `ship.sh`, `sheets/`;
  - `MANIFEST.md`: one line per asset with its verdict, numbers, run count, and whether it is skin or procedural.
- **No `MASTERS.json` record is committed unless its master upload succeeded.** The Codex sandbox has no network, so a Codex worker commits **no** `src/assets/art`, `art-src` or contact-sheet files: it hands off raws only, with `ship.sh`. A runner with network (orchestrator or a Claude pack) does the shipping:
  1. creates a worktree on branch `art/floors`;
  2. runs `ship.sh`;
  3. uploads each master with the `rclone copyto` line `process.mjs` prints, and checks the sha256 against `MASTERS.json`;
  4. runs `pnpm art:check && pnpm art:sheet bathhouses && pnpm art:sheet inkedPage`, then repeats the visual check in §7;
  5. commits explicit paths per ux-art-briefs §1 COMMIT: `art(floors): UA-21 UA-26 <n> floors`. Paths: `src/assets/art/tiles/{bathhouses,inkedPage}/…`, `art-src/tiles/…`, `art-src/MASTERS.json`, `docs/art/contact/{bathhouses,inkedPage}.png`;
  6. writes `/tmp/floors.mbox` with `git format-patch --binary`.
- **Keep going** (§0 point 4): do not stop while queue items are unfinished. Save each step's output to `/tmp/floors-raw` immediately.
- **Report** once, per §1 REPORT, under 250 words. Give ArtIds done against the 9 (8 required plus 1 optional), skin or procedural per set, the §7 results with lattice and within numbers, rejects, and the exit reason if you stopped early.

## 9. `floors.cjs` (tested 2026-11-29; save outside the repo)

```js
// node floors.cjs <set> <outDir> [skin.png]: periodic, edge-shared 128 px floor variants, no baked light.
// Run from the repo root with NODE_PATH=<host checkout>/node_modules. Writes <outDir>/<district>-<variant>.png.
const sharp = require('sharp');
const [, , SET, OUT, SKIN] = process.argv;
const N = 128, S = 4, P = N * S, GRAIN = 4, RING = 0.8; // build at 512, 4x4 box-average to 128 (exact, periodic-safe)
const THERMAE = { pal: ['#25373B', '#5F8482', '#ACC7BE'], mortar: 3, joint: 0.45,
  sample: 'src/assets/art/tiles/bathhouses/floor-a.webp', ref: 'src/assets/art/tiles/bathhouses/floor-a.webp' };
const PAGE = { pal: ['#373239', '#867A72', '#D9CDB5'], mortar: 6, joint: 0.12, t: [0.44, 0.56], hue: 0.25, ring: true, mean: 118, sd: 4.5 };
const SETS = { // v: variant -> [seed, stones per side, jitter]; kerb: [first row, last row, ramp value] of a border's top kerb
  bathhouses: { ...THERMAE, v: { b: [211, 18, 0.9], c: [307, 22, 0.7], d: [401, 20, 1] } },
  bathhousesBorder: { ...THERMAE, kerb: [0, 26, 0.7], v: { border: [503, 20, 0.9] } },
  inkedPage: { ...PAGE, v: { a: [11, 8, 0.8], b: [23, 8, 0.9], c: [37, 8, 0.75], d: [53, 8, 1] } },
  inkedPageBorder: { ...PAGE, ref: '/tmp/floors-raw/inkedPage-a.png', kerb: [0, 26, 0.72], v: { border: [71, 8, 0.8] } },
};
const cfg = SETS[SET], hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), pal = cfg.pal.map(hex);
const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const lerp = (a, b, t) => a + (b - a) * t, L = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
const ramp = (t) => pal[0].map((_, c) => (t < 0.5 ? lerp(pal[0][c], pal[1][c], t * 2) : lerp(pal[1][c], pal[2][c], t * 2 - 1)));
const rgbOf = async (f) => Float32Array.from(await sharp(f).removeAlpha().resize(N, N).raw().toBuffer());
async function skinTile(vi) { // high-passed painted skin, another window per variant, periodic by overlap blending
  if (!SKIN) return null;
  const W = 1024, B = 64, g = await sharp(SKIN).greyscale().resize(W, W).raw().toBuffer();
  const bl = await sharp(g, { raw: { width: W, height: W, channels: 1 } }).blur(4).raw().toBuffer();
  const ox = (vi % 2) * (W - P - B), oy = ((vi >> 1) % 2) * (W - P - B), hp = (x, y) => g[(oy + y) * W + ox + x] - bl[(oy + y) * W + ox + x];
  const mix = (a, b, w) => (a * w + b * (1 - w)) / Math.hypot(w, 1 - w); // keeps the grain's contrast through the blend
  const row = (x, y) => (x < B ? mix(hp(x, y), hp(x + P, y), x / B) : hp(x, y));
  const out = new Float32Array(P * P);
  for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) out[y * P + x] = y < B ? mix(row(x, y), row(x, y + P), y / B) : row(x, y);
  const sd = Math.sqrt(out.reduce((a, v) => a + v * v, 0) / out.length); // fixed grain strength, clipped: a stray shape cannot survive
  return out.map((v) => Math.max(-2.5, Math.min(2.5, v / sd)) * GRAIN);
}
(async () => {
  const sample = cfg.sample ? await rgbOf(cfg.sample) : null, out = {}, names = Object.keys(cfg.v);
  for (const [vi, name] of names.entries()) {
    const [seed, cells, jit] = cfg.v[name], own = rng(seed), ring = rng(7), r = rng(seed * 7 + 1), pts = [];
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
      const shared = cfg.ring && (i === 0 || j === 0 || i === cells - 1 || j === cells - 1), q = shared ? ring : own, J = shared ? 0.6 : jit;
      const p = [((i + 0.5 + J * (q() - 0.5)) * P) / cells, ((j + 0.5 + J * (q() - 0.5)) * P) / cells, q(), q()];
      if (shared) p[2] = 0.5 + (p[2] - 0.5) * RING; // shared edge stones: joints continue; RING<1 flattens them (too flat reads as a frame)
      pts.push(p);
    }
    const col = pts.map((p) => {
      if (sample) { const i = Math.floor(p[2] * N * N) * 3; return [sample[i], sample[i + 1], sample[i + 2]]; }
      const c = ramp(lerp(cfg.t[0], cfg.t[1], p[2])), h = c.map((v, k) => lerp(v, pal[2][k], cfg.hue * p[3]));
      return h.map((v) => (v * L(c)) / L(h)); // hue moves, value holds
    });
    const skin = await skinTile(vi), big = new Float32Array(P * P * 3), k0 = cfg.kerb && cfg.kerb[1] * S;
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
      let d1 = 1e9, d2 = 1e9, k1 = 0;
      for (let k = 0; k < pts.length; k++) {
        let dx = Math.abs(x - pts[k][0]), dy = Math.abs(y - pts[k][1]);
        dx = Math.min(dx, P - dx); dy = Math.min(dy, P - dy);
        const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; k1 = k; } else if (d < d2) d2 = d;
      }
      const kerb = cfg.kerb && y < k0, edge = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) / cfg.mortar);
      const c = kerb ? ramp(cfg.kerb[2]) : col[k1], dark = kerb ? (y >= k0 - 3 ? cfg.joint * 2 : 0) : (1 - edge) * cfg.joint;
      const n = (r() - 0.5) * 6 + (skin ? skin[y * P + x] : 0);
      for (let i = 0; i < 3; i++) big[(y * P + x) * 3 + i] = c[i] * (1 - dark) + n;
    }
    const t = new Float32Array(N * N * 3);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) for (let i = 0; i < 3; i++) t[(((y / S) | 0) * N + ((x / S) | 0)) * 3 + i] += big[(y * P + x) * 3 + i] / (S * S);
    out[name] = t;
  }
  const stat = (f, y0 = 0) => { const l = []; for (let i = y0 * N * 3; i < f.length; i += 3) l.push(L([f[i], f[i + 1], f[i + 2]]));
    const m = l.reduce((a, b) => a + b) / l.length; return [m, Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length)]; };
  const ref = cfg.ref ? await rgbOf(cfg.ref) : out[names[0]], [rm, rs] = cfg.mean ? [cfg.mean, cfg.sd] : stat(ref);
  for (const name of names) {
    const f = out[name], [m, s] = stat(f, cfg.kerb ? cfg.kerb[1] : 0); // a border is matched below its kerb
    for (let i = 0; i < f.length; i++) f[i] = rm + (f[i] - m) * (rs / s); // every variant: the same mean and contrast
    if (f !== ref) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { // pull a 4 px ring to the reference; outer pixel exact
      if (cfg.kerb && y < cfg.kerb[1]) continue; // a border's kerb side faces off-board: no match there
      const d = Math.min(x, y, N - 1 - x, N - 1 - y); if (d >= 4) continue;
      const w = d === 0 ? 1 : (1 - d / 4) ** 1.5;
      for (let i = 0; i < 3; i++) { const j = (y * N + x) * 3 + i; f[j] = lerp(f[j], ref[j], w); }
    }
    const buf = Buffer.from(Array.from(f, (c) => Math.max(0, Math.min(255, Math.round(c)))));
    const file = `${OUT}/${SET.replace('Border', '')}-${name}.png`;
    await sharp(buf, { raw: { width: N, height: N, channels: 3 } }).png().toFile(file);
    console.log(`${file}: mean/sd ${stat(f, cfg.kerb ? cfg.kerb[1] : 0).map((n) => n.toFixed(1)).join(' / ')}`);
  }
})();
```
