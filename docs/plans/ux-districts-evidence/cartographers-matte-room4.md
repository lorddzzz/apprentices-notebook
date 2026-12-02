# Cartographers matte pair · phone check

2026-12-02, local `dev` on `e48099c` with the matte pair applied. Tandem Chromium, 375×812 CSS pixels with touch. Opened the memory-backed `crossroads-no-way-home` fixture, tapped **Through the doorway** and **Done**, and waited for the room intro to finish.

- The Sestante, room 4 of 6, **The struck pages**. The Surveyor at G1 and Tracer at D5 each rendered from its new Cartographers WebP. The Surveyor’s tall silhouette and the Tracer’s pointed posture and diagonal prop remain distinct. The tether label crosses the Tracer’s lower body in both views. [Colour](cartographers-matte-room4-colour.png) · [Greyscale](cartographers-matte-room4-grey.png)
- With `zeroArt=1`, both figures used their distinct vector tokens on the same cells. The tether, outline marks and End turn remained visible. [Zero art](cartographers-matte-room4-zero.png)
- The two 128×176 images total 12,692 bytes, down from 15,742 bytes. The art checker covers the paired silhouettes, sidecars and master records.
- The player ran the upload and read-back from a Mac terminal. Both remote SHA-256 values matched the staged master records. The previous Surveyor source is pinned by Git revision and SHA-256 in its sidecar.

| Master | Immutable R2 object | Verified SHA-256 |
|---|---|---|
| Tracer | `foes/cartographers/tracer.matte-9dd6432e929a.master.png` | `9dd6432e929aa9209831ace2fb88d01b72f1806f09a394b5fc9fe513a2e84396` |
| Surveyor | `foes/cartographers/surveyor.matte-03d95f2f43cf.master.png` | `03d95f2f43cfa72509b8473115b00f42a9da51ff63beb28b47b04166bbc4bcb6` |

The broader UD-G5 blur and interaction checks remain open.

The fast gate passed with Vitest threads. All 482 files passed, with 9,245 passing tests and 17 existing todos.
