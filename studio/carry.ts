import { readFileSync } from 'node:fs';
import { DISTRICTS, encountersOf } from '$data';
import { type Action, applyAction, type BattleState } from '$engine';
import { startBattle } from '../src/app/flow';
import { parseSaveText, saveText } from '../src/app/save';
import { acts } from './players';
import { DISTRICTS_OPEN, PAIR, saveOfTrip } from './room';

/** A fight somebody is in the middle of: the save, and the board it stands at. */
export interface Carried {
  at: string;
  text: string;
  board: string;
}
export interface Carry {
  fights: number;
  /** Open on the same board, with the same moves behind them. */
  same: number;
  /** Open on another board, or start over: the player loses the moves of one fight. */
  restart: string[];
  /** The new game will not take the save at all. */
  lost: string[];
}

const boardOf = (s: BattleState): string => JSON.stringify([s.units, s.tiles, s.round]);

/** Fights in progress in this build: every district and ordinary depth, a few seeds, three moves in. */
export function makeCarried(seeds = 8): Carried[] {
  const out: Carried[] = [];
  for (const district of DISTRICTS_OPEN)
    encountersOf(district).forEach((e, room) => {
      if (e.heart) return;
      for (let seed = 1; seed <= seeds; seed++) {
        const save = saveOfTrip(district, room, seed);
        let state = startBattle(save).state;
        const moves: Action[] = [];
        for (let i = 0; i < 3 && state.phase === 'player'; i++) {
          const options = PAIR.flatMap((id) => acts(state, id));
          const move = options[(seed * 7 + i * 3) % Math.max(1, options.length)];
          moves.push(move ?? { type: 'endTurn' });
          state = applyAction(state, move ?? { type: 'endTurn' }).state;
        }
        if (state.phase !== 'player' || !save.trip) continue;
        save.trip = { ...save.trip, actions: moves };
        const text = saveText(save);
        out.push({
          at: `${DISTRICTS[district].name}/${room + 1} seed ${seed}`,
          text,
          board: boardOf(startBattle(parseSaveText(text)).state),
        });
      }
    });
  return out;
}

export function checkCarried(file: string): Carry {
  const fights = JSON.parse(readFileSync(file, 'utf8')) as Carried[];
  const r: Carry = { fights: fights.length, same: 0, restart: [], lost: [] };
  for (const f of fights) {
    try {
      const save = parseSaveText(f.text);
      try {
        if (boardOf(startBattle(save).state) === f.board) r.same++;
        else r.restart.push(f.at);
      } catch {
        // The game itself does this: drop the moves and open the fight again.
        if (save.trip) startBattle({ ...save, trip: { ...save.trip, actions: [] } });
        r.restart.push(f.at);
      }
    } catch {
      r.lost.push(f.at);
    }
  }
  return r;
}
