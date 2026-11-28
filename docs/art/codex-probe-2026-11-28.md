# Codex art-worker probe

## A. Environment

The built-in `image_gen.imagegen` accepted both requested WebP references in all seven calls. Calls returned in 22–168 seconds under concurrent load. Model, seed, size choices, quality and format controls are unexposed. Every response was PNG. The clone default store lacked Sharp. All four network checks failed at DNS. A writable copy of the host pnpm store installed the lockfile entirely offline in 6.4 s. The adjacent checkout’s Sharp also ran the canonical processor and passed the fire asset’s `art:check` in a temporary root. Staging was readable but sandbox writes failed. `/tmp` was readable and writable.

## B. Image tests

The verdict table below covers the four original tests, two native-alpha variants and the lamp retry.

## C. Worker recipe

- **Opaque scene**. Request the brief’s aspect ratio, muted values, calm middle 60%, no UI or combat figures. Downscale and review the 375 px crop.
- **Opaque floor**. Square overhead, even stone values without pools. Process to 128² with `--tile`, using `--edge-from` for variants B–D. Check mixed neighbours and full-board repeats.
- **Figure**. Use native alpha, attach identity, style crop and palette. Ask for a high 3/4 silhouette, visible feet and no shadow. Declare foot contact and body height to the processor.
- **Glow**. Use 07’s abstract black-matte prompt. Key luma above the measured floor and unmatte the hue. Inspect for scenery and force the outer rim to zero.
- **Strip/plate**. Try native alpha first. For warm paper, sampled magenta key with spill removal also worked. Check both grounds and interior opacity.
- **Seamless texture**. Request periodic edge crossings and uniform density. Half-offset, repair seams and inspect 3×3. Use deterministic periodic streaks if the rain still fails.

Preflight cached Sharp before generation. Save each PNG, prompt, ref hashes and verdict immediately. Continue through the queue or two retries per asset. Configure a 90-minute runner deadline with per-call heartbeats, resumable checkpoints and logged exit reasons. Historical early exits remain unexplained. If processor preflight fails, hand off raws for processing.

## Evidence

| Probe | Seconds | Verdict |
|---|---:|---|
| 01. Black fire | 78.61 | Luminance key passed the temporary ship check. One faint rim pixel remained in the full-size keyed PNG. |
| 02. Black lamp | 52.35 | Rejected. The alpha conversion worked, but it preserved rain and paving painted into the light. |
| 03. Magenta paper | 99.53 | Sampled-matte key removed the background and preserved an opaque paper core. Slight edge coloration on dark. |
| 04. Grey rain | 22.70 | Offset-wrap exposed discontinuities and some warm streaks. The project blend reduced the left/right difference but increased top/bottom. Review before accepting. |
| 05. Native-alpha fire | 167.74 | Real alpha and usable glow. Faint outer haze remains. |
| 06. Native-alpha paper | 137.37 | Real alpha and fine torn fibers. Core samples were alpha 252–253. |
| 07. Black lamp retry | 22.45 | Restricting references to emitted hue and requesting an abstract mask produced a clean amber pool. Five rim pixels remained at alpha 1. |

```ts
image_gen.imagegen({
  prompt: string,
  referenced_image_paths?: string[] | null, // Two tested; maximum undisclosed.
  num_last_images_to_include?: number | null, // Alternate input, up to five recent images.
  transparent_background?: boolean // Defaults false.
}) // Returns image_url and optional output_hint.
```

Both reference paths and the transparency flag were supplied in each numbered log. Native reference paths were absolute. `*.prompt.txt` records the exact prompt. `*.raw.png` contains untouched PNG bytes. The only retry was 07. Square outputs were 1254×1254, strips 2172×724. `PIXELS.jsonl` records per-image byte counts, modes, rim metrics and alpha measurements. `VERIFY.txt` records paper core and rain seam measurements. Native rain edge RGB MAE was 2.511/1.829 versus 0.961/0.670 at interior joins. `*-on-*.png`, `*-keyed.png`, `04-rain-grey-offset-wrap.png` and `04-rain-grey-repeat.png` show the actual conversions.

```text
ENVIRONMENT.txt    curl npm/GitHub/npmmirror/Yarn: exit 6 (DNS); HTTP 000
                   Python 3.14.6; PIL and numpy ModuleNotFoundError
                   sips available; magick, convert and ffmpeg absent from PATH
                   node 24.19.0; pnpm 11.19.0
                   pnpm store path -> <clone>/.pnpm-store/v11 (initially absent)
                   /tmp read/write exit 0; ~/art-raw-staging write denied
DEPENDENCIES.txt   pnpm art:process --help -> registry ENOTFOUND, exit 1
OFFLINE-CACHE.txt  host SQLite package_index: sharp@0.35.5, darwin-x64 native and libvips
OFFLINE-INSTALL.txt  pnpm install --offline --frozen-lockfile --ignore-scripts
                   with copied host store: reused 398, downloaded 0; Sharp 0.35.5; exit 0
CANONICAL.txt      NODE_PATH=<adjacent checkout>/node_modules node scripts/art/process.mjs
                   scratch probes exit 0; sips preserved alpha on resize
SHIP-PROOF.txt     props/shared/fx-fire: 128×128, 4004 bytes; art:check passed; exit 0
```

The shell transcripts include the commands and outputs. Reference hashes and initial HEAD are in `ENVIRONMENT.txt`. The final repository status is empty in `GIT-FINAL.txt`. The historical worker logs were unavailable for this probe.
