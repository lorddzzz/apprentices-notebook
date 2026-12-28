/**
 * Pictures for a note (BL-138, PL-5, PL-8): getting one from the shared screen or a chosen file, and
 * drawing the marks on the half-size copy.
 */
import type { Mark, Shot } from './note';

export type Bytes = Uint8Array<ArrayBuffer>;

/** The largest a file may be, in bytes. */
export const SHOT_LIMIT = 600_000;
export const MARKED_LIMIT = 200_000;

/** Pen width and pin radius as a share of the picture's width; the panel draws with the same ones. */
export const PEN = 0.012;
export const PIN_RADIUS = 0.045;
export const MARK_INK = '#d4145a';
export const MARK_HALO = '#ffffff';

/**
 * How long to wait for a frame made after the tap. A still screen sends none, and then the last one
 * is already right.
 */
const FRAME_WAIT_MS = 600;
/** The share prompt needs this long to leave the screen. */
const PROMPT_FADE_MS = 800;
/** A few frames a second are enough for stills and cost the game least. */
const FRAME_RATE = 5;

interface Size {
  width: number;
  height: number;
}

/**
 * `exact` when the page fills the screen and the picture has its shape: then a place on the picture is
 * the same place on the page. A browser bar or a rotated phone breaks that.
 */
export function mappingFor(picture: Size, page: Size, screen: Size): Shot['mapping'] {
  const fills =
    Math.abs(page.width - screen.width) <= 1 && Math.abs(page.height - screen.height) <= 1;
  const shape = picture.width / picture.height / (page.width / page.height);
  return fills && Math.abs(shape - 1) <= 0.01 ? 'exact' : 'none';
}

/** Encodes smaller and smaller until the file fits; the last try is used even when it does not. */
export async function encodeWithin(
  encode: (scale: number, quality: number) => Promise<Bytes>,
  limit: number,
): Promise<Bytes> {
  let bytes: Bytes = new Uint8Array();
  for (const scale of [1, 0.75, 0.5]) {
    for (const quality of [0.85, 0.7, 0.55]) {
      bytes = await encode(scale, quality);
      if (bytes.length <= limit) return bytes;
    }
  }
  return bytes;
}

export interface Picture {
  bytes: Bytes;
  width: number;
  height: number;
}

type Drawable = HTMLVideoElement | ImageBitmap;

async function jpegOf(
  source: Drawable,
  size: Size,
  limit: number,
  over?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): Promise<Picture> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  const bytes = await encodeWithin(async (scale, quality) => {
    canvas.width = Math.round(size.width * scale);
    canvas.height = Math.round(size.height * scale);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    over?.(ctx, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => {
      canvas.toBlob(done, 'image/jpeg', quality);
    });
    if (!blob) throw new Error('the picture could not be made');
    return new Uint8Array(await blob.arrayBuffer());
  }, limit);
  return { bytes, width: canvas.width, height: canvas.height };
}

export function blobOf(bytes: Bytes): Blob {
  return new Blob([bytes], { type: 'image/jpeg' });
}

/** A picture the player chose; re-encoded, which also drops where and when it was taken. */
export async function pictureFromFile(file: Blob): Promise<Picture> {
  const image = await createImageBitmap(file);
  try {
    return await jpegOf(image, image, SHOT_LIMIT);
  } finally {
    image.close();
  }
}

/** The half-size copy with the marks burnt in. */
export async function markedCopy(clean: Bytes, marks: readonly Mark[]): Promise<Bytes> {
  const image = await createImageBitmap(blobOf(clean));
  try {
    const half = { width: Math.round(image.width / 2), height: Math.round(image.height / 2) };
    const { bytes } = await jpegOf(image, half, MARKED_LIMIT, (ctx, w, h) =>
      drawMarks(ctx, marks, w, h),
    );
    return bytes;
  } finally {
    image.close();
  }
}

export function drawMarks(
  ctx: CanvasRenderingContext2D,
  marks: readonly Mark[],
  width: number,
  height: number,
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const mark of marks) {
    if (mark.kind === 'stroke') {
      for (const [ink, thick] of [
        [MARK_HALO, 2],
        [MARK_INK, 1],
      ] as const) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = PEN * width * thick;
        ctx.beginPath();
        mark.points.forEach(([x, y], i) => {
          if (i === 0) ctx.moveTo(x * width, y * height);
          ctx.lineTo(x * width, y * height);
        });
        ctx.stroke();
      }
    } else {
      const radius = PIN_RADIUS * width;
      ctx.beginPath();
      ctx.arc(mark.x * width, mark.y * height, radius, 0, Math.PI * 2);
      ctx.fillStyle = MARK_INK;
      ctx.fill();
      ctx.strokeStyle = MARK_HALO;
      ctx.lineWidth = radius * 0.2;
      ctx.stroke();
      ctx.fillStyle = MARK_HALO;
      ctx.font = `bold ${radius * 1.2}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(mark.n), mark.x * width, mark.y * height);
    }
  }
}

// ── The shared screen ──

export type GrabResult =
  | { ok: true; picture: Picture }
  | { ok: false; why: 'unsupported' | 'refused' | 'failed' };

export interface ScreenDeps {
  /** `navigator.mediaDevices.getDisplayMedia`, or null where the browser has none. */
  share: (() => Promise<MediaStream>) | null;
  /** Opens the stream; `next` waits for a newer frame, `picture` takes the one on show. */
  open(stream: MediaStream): Promise<FrameSource>;
  wait(ms: number): Promise<void>;
}

export interface FrameSource {
  next(timeoutMs: number): Promise<void>;
  picture(): Promise<Picture>;
  close(): void;
}

/** One sharing session, kept open between notes so the phone asks only once. */
export class SharedScreen {
  private live: { track: MediaStreamTrack; source: FrameSource } | null = null;

  constructor(private readonly deps: ScreenDeps) {}

  get sharing(): boolean {
    return this.live !== null && this.live.track.readyState === 'live';
  }

  /**
   * Takes a picture. Call it straight from a touch or a click: the share prompt is only allowed
   * there, so nothing may be awaited before `share`. `settleMs` lets something of ours leave the
   * screen first.
   */
  async grab(settleMs = 0): Promise<GrabResult> {
    // A muted track is one the phone has paused, usually after the app was in the background.
    if (this.live && (!this.sharing || this.live.track.muted)) this.stop();
    try {
      if (!this.live) {
        if (!this.deps.share) return { ok: false, why: 'unsupported' };
        const asked = this.deps.share();
        let stream: MediaStream;
        try {
          stream = await asked;
        } catch {
          return { ok: false, why: 'refused' };
        }
        const track = stream.getVideoTracks()[0];
        if (!track) return { ok: false, why: 'failed' };
        const source = await this.deps.open(stream).catch((e: unknown) => {
          track.stop();
          throw e;
        });
        this.live = { track, source };
        track.addEventListener('ended', () => this.stop());
        await this.deps.wait(PROMPT_FADE_MS);
      } else if (settleMs > 0) await this.deps.wait(settleMs);
      const { source } = this.live;
      await source.next(FRAME_WAIT_MS);
      return { ok: true, picture: await source.picture() };
    } catch {
      this.stop();
      return { ok: false, why: 'failed' };
    }
  }

  stop(): void {
    this.live?.track.stop();
    this.live?.source.close();
    this.live = null;
  }
}

async function openVideo(stream: MediaStream): Promise<FrameSource> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  await video.play();
  return {
    next: (timeoutMs) =>
      new Promise((resolve) => {
        const timer = setTimeout(resolve, timeoutMs);
        video.requestVideoFrameCallback?.(() => {
          clearTimeout(timer);
          resolve();
        });
      }),
    async picture() {
      const size = { width: video.videoWidth, height: video.videoHeight };
      if (size.width === 0 || size.height === 0) throw new Error('no frame yet');
      return jpegOf(video, size, SHOT_LIMIT);
    },
    close() {
      video.srcObject = null;
    },
  };
}

export function browserScreen(): SharedScreen {
  const media = navigator.mediaDevices as MediaDevices | undefined;
  return new SharedScreen({
    share:
      typeof media?.getDisplayMedia === 'function'
        ? () => media.getDisplayMedia({ video: { frameRate: { max: FRAME_RATE } }, audio: false })
        : null,
    open: openVideo,
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  });
}
