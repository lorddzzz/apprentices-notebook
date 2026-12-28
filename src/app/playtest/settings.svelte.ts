import { localPrefsBackend, type PrefsBackend } from '../prefs';
import { NO_SETTINGS, PLAYTEST_KEY, type PlaytestSettings, parseSettings } from './key';

/** Reactive settings; every change is written at once. A blocked storage keeps them for this session. */
export function createSettings(backend: PrefsBackend): {
  readonly now: PlaytestSettings;
  set(change: Partial<PlaytestSettings>): void;
} {
  let now = $state.raw<PlaytestSettings>(NO_SETTINGS);
  try {
    now = parseSettings(backend.read());
  } catch {
    // storage blocked: no key, so no logger
  }
  return {
    get now() {
      return now;
    },
    set(change) {
      now = { ...now, ...change };
      try {
        backend.write(JSON.stringify(now));
      } catch {
        // storage blocked: holds for this session
      }
    },
  };
}

export const settings = createSettings(
  typeof localStorage === 'undefined'
    ? { read: () => null, write: () => {} }
    : localPrefsBackend(PLAYTEST_KEY),
);
