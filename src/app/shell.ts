export type ShellMode = { mode: 'phone' | 'column'; hint: boolean };

/** Below this width the app fills the window (a phone); from it up, a centred column. */
export const COLUMN_MIN_WIDTH = 600;
/** A landscape window shorter than this is a phone on its side: still phone layout, plus a hint. */
export const LANDSCAPE_MAX_HEIGHT = 500;
export const COLUMN_MAX_WIDTH = 480;
export const COLUMN_MAX_HEIGHT = 1000;

/** Pure: which shell the window size gets. The hint is never a gate. */
export function shellMode(width: number, height: number): ShellMode {
  if (width >= COLUMN_MIN_WIDTH && height >= LANDSCAPE_MAX_HEIGHT)
    return { mode: 'column', hint: false };
  return { mode: 'phone', hint: width > height && height < LANDSCAPE_MAX_HEIGHT };
}
