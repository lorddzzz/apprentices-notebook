/**
 * The logger's settings on this phone (BL-138, PL-10): the GitHub key, the backup button, and what
 * was wrong with the key last time. In a device key of its own, so a copied save never holds it.
 */
export const PLAYTEST_KEY = 'apprentices-notebook:playtest';

export type KeyProblem = 'refused' | 'unreachable';

export interface PlaytestSettings {
  key: string | null;
  backup: boolean;
  problem: KeyProblem | null;
}

export const NO_SETTINGS: PlaytestSettings = { key: null, backup: false, problem: null };

/** Only keys of this shape are taken, because `scrub` can then find them in any text. */
const KEY_SHAPE = /^(?:github_pat_\w{20,}|gh[a-z]_\w{20,})$/;

export function cleanKey(text: string): string | null {
  const key = text.trim();
  return KEY_SHAPE.test(key) ? key : null;
}

export function parseSettings(raw: string | null): PlaytestSettings {
  if (raw === null) return NO_SETTINGS;
  try {
    const value = JSON.parse(raw) as Record<string, unknown> | null;
    const key = typeof value?.key === 'string' ? cleanKey(value.key) : null;
    const problem = value?.problem;
    return {
      key,
      backup: value?.backup === true,
      problem: problem === 'refused' || problem === 'unreachable' ? problem : null,
    };
  } catch {
    return NO_SETTINGS;
  }
}
