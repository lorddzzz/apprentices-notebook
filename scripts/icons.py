"""Regenerate the app icons in public/ from the two icon masters.

Usage: python3 scripts/icons.py <detailed-master> <simple-master>
Needs Pillow and NumPy. The masters live in the art archive, not in Git (UA-D15).

- detailed master: full-bleed square painting (book with the APPRENTICE title).
- simple master: the plainer book drawn as a rounded app tile on a dark backdrop.

Outputs (public/):
  favicon.ico (16, 32, 48), pwa-64x64.png, pwa-192x192.png
      simple tile, transparent outside its rounded corners
  apple-touch-icon-180x180.png
      simple tile, full-bleed square (iOS draws its own rounded mask)
  pwa-512x512.png, maskable-icon-512x512.png
      detailed painting, full-bleed square
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'public'


def tile_box(rgb: np.ndarray) -> tuple[int, int, int, int]:
    """Bounding box of the light tile on the simple master's flat dark backdrop."""
    bg = rgb[4, 4].astype(int)
    d = np.abs(rgb.astype(int) - bg).sum(axis=2)
    m = d > 60
    ys = np.where(m.any(axis=1))[0]
    xs = np.where(m.any(axis=0))[0]
    return int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1


def tile_alpha(size: int, inset: float = 3.0, n: float = 5.3) -> np.ndarray:
    """Alpha of the tile's rounded outline, a superellipse |x|^n + |y|^n <= 1 fitted to the
    simple master (its corners run about a quarter of the side), drawn 4x supersampled."""
    ss = 4
    c = (np.arange(size * ss) + 0.5) / ss - size / 2
    half = size / 2 - inset
    u = np.abs(c) / half
    inside = (u[None, :] ** n + u[:, None] ** n) <= 1
    return inside.reshape(size, ss, size, ss).mean(axis=(1, 3))


def fill_outside(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Paint the transparent corners with the tile's own colours (push-pull fill)."""
    out = rgb.astype(float)
    known = alpha >= 0.999
    w = Image.fromarray(np.uint8(known * 255))
    for radius in (4, 12, 32, 80):
        num = np.asarray(
            Image.fromarray(np.uint8(out * known[..., None])).filter(ImageFilter.GaussianBlur(radius))
        ).astype(float)
        den = np.asarray(w.filter(ImageFilter.GaussianBlur(radius))).astype(float)[..., None] / 255
        est = np.where(den > 0.01, num / np.maximum(den, 1e-6), out)
        newly = (~known) & (den[..., 0] > 0.01)
        out[newly] = est[newly]
        known = known | newly
        w = Image.fromarray(np.uint8(known * 255))
    a = alpha[..., None]
    return np.uint8(rgb * a + out * (1 - a))


def resize(im: Image.Image, size: int) -> Image.Image:
    return im.resize((size, size), Image.Resampling.LANCZOS)


def main(detailed_path: str, simple_path: str) -> None:
    detailed = Image.open(detailed_path).convert('RGB')
    side = min(detailed.size)
    detailed = detailed.crop((0, 0, side, side))

    simple_rgb = np.asarray(Image.open(simple_path).convert('RGB'))
    x0, y0, x1, y1 = tile_box(simple_rgb)
    s = min(x1 - x0, y1 - y0)
    tile = simple_rgb[y0 : y0 + s, x0 : x0 + s]
    alpha = tile_alpha(s)

    rounded = Image.fromarray(np.dstack([tile, np.uint8(alpha * 255)]), 'RGBA')
    square = Image.fromarray(fill_outside(tile, alpha), 'RGB')

    resize(rounded, 64).save(OUT / 'pwa-64x64.png', optimize=True)
    resize(rounded, 192).save(OUT / 'pwa-192x192.png', optimize=True)
    resize(rounded, 256).save(OUT / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
    resize(square, 180).save(OUT / 'apple-touch-icon-180x180.png', optimize=True)
    resize(detailed, 512).save(OUT / 'pwa-512x512.png', optimize=True)
    resize(detailed, 512).save(OUT / 'maskable-icon-512x512.png', optimize=True)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
