import { artIds, artUrl } from '$ui/art/registry';
import { BUILD } from '../build';
import { game, lab } from '../instance';
import { prefs } from '../prefs.svelte';
import { router } from '../router.svelte';
import { toast } from '../toasts.svelte';
import { freezeGame, readContext } from './context';
import type { GitHubDeps } from './github';
import { PlaytestLogger } from './logger.svelte';
import { startMonitors } from './monitors';
import { browserScreen, mappingFor, markedCopy, pictureFromFile } from './picture';
import { indexedDbStore } from './queue';
import { settings } from './settings.svelte';
import { artNamer, collectTargets } from './targets';

/** Loaded only once a key is set (or the Playtest settings are open), so nothing here costs a player. */
export const github: GitHubDeps = {
  fetch: (...args) => fetch(...args),
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

const monitors = startMonitors(window);
const screen = browserScreen();
const artName = artNamer(
  new Map(
    artIds().flatMap((id): [string, string][] => {
      const url = artUrl(id);
      return url === null ? [] : [[id, url]];
    }),
  ),
);
const page = () => ({ width: window.innerWidth, height: window.innerHeight });

export const logger = new PlaytestLogger({
  ...github,
  store: indexedDbStore(),
  key: () => settings.now.key,
  problem: () => settings.now.problem,
  setProblem: (problem) => settings.set({ problem }),
  now: () => new Date(),
  read() {
    const root = document.querySelector('main') ?? document.body;
    return {
      context: readContext({
        game,
        lab,
        route: router.route,
        params: router.params,
        root,
        win: window,
        build: BUILD,
        motion: prefs.motion,
        monitors,
        sharing: screen.sharing,
      }),
      targets: collectTargets(root, artName, page()),
    };
  },
  freeze: () => freezeGame(game, lab, document),
  grab: (settleMs) => screen.grab(settleMs),
  mapping: (picture) => mappingFor(picture, page(), window.screen),
  fromFile: pictureFromFile,
  marked: markedCopy,
  say: toast,
});
