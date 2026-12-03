import { DISTRICTS, type DistrictId } from '$data';

/**
 * DR2-J2. What the homecoming picture takes from the district it came back from: a colour wash
 * (the district's own `--district-*` light tokens, set by `[data-world][data-district]`) and one
 * short motif line (the district's map line, `DistrictData.line`). Code only: no art, no text of
 * its own. Strengths are fixed and small so the shared painting stays the Study picture.
 */
export interface HomecomingWash {
  /** The motif caption: the district's own line, first letter capitalised, no end stop. */
  motif: string;
  /** CSS `background` for the wash layer; reads the plane's `--district-*` tokens. */
  background: string;
  /** Opacity of the wash layer over the painting. */
  opacity: number;
  /** CSS `background` for the scrim behind the caption, so the caption keeps its contrast. */
  scrim: string;
}

const WASH_DARK = 62;
const WASH_LIGHT = 40;

export function homecomingWash(district: DistrictId): HomecomingWash {
  const line = (DISTRICTS[district]?.line ?? '').trim().replace(/[.]+$/, '');
  return {
    motif: line.charAt(0).toUpperCase() + line.slice(1),
    background: `linear-gradient(to bottom, color-mix(in srgb, var(--district-dark) ${WASH_DARK}%, transparent), color-mix(in srgb, var(--district-light) ${WASH_LIGHT}%, transparent))`,
    opacity: 0.85,
    scrim:
      'linear-gradient(to top, color-mix(in srgb, var(--district-dark) 92%, black) 0%, transparent 100%)',
  };
}
