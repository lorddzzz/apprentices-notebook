import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Action, BattleState } from '$engine';
import { PLANTS_BY_ID } from './plantIndex';
import { command, optionsText, viewText } from './play';
import { type LoadoutId, openRoom, roomFrom } from './room';

/**
 * Lets a reading player (a model, or you in a terminal) play one fight as text.
 * `node play.mjs <file> look|options|move <who> <tile>|do <n>|end ...`, several commands in one call.
 * The save file holds a sealed case, so the player is not told what is being tested.
 */
interface Seat {
  sealed: string;
  actions: Action[];
}
interface Case {
  plant: string;
  room: string;
  seed: number;
  loadout: LoadoutId;
}
export const seal = (c: Case): string => Buffer.from(JSON.stringify(c)).toString('base64');

const [file = '', ...words] = process.argv.slice(2);
if (file === 'deal') {
  const [out = '', plant = 'none', room = 'seam/1/1', seed = '1', loadout = 'starter'] = words;
  const seat: Seat = {
    sealed: seal({ plant, room, seed: Number(seed), loadout: loadout as LoadoutId }),
    actions: [],
  };
  writeFileSync(out, JSON.stringify(seat));
} else if (!existsSync(file)) {
  console.log('No such fight.');
} else {
  const seat = JSON.parse(readFileSync(file, 'utf8')) as Seat;
  const c = JSON.parse(Buffer.from(seat.sealed, 'base64').toString()) as Case;
  const plant = PLANTS_BY_ID.get(c.plant);
  if (!plant) throw new Error('Unknown case');
  const ref = roomFrom(c.room);
  plant.apply(ref);
  let s: BattleState = openRoom(ref, c.seed, c.loadout);
  const after = (a: Action, next: BattleState): BattleState =>
    a.type === 'endTurn' && plant.hooks?.afterFoes ? plant.hooks.afterFoes(next) : next;
  for (const a of seat.actions) s = after(a, command(s, a).state);
  const said: string[] = [];
  const cmds = words
    .join(' ')
    .split(',')
    .map((w) => w.trim())
    .filter(Boolean);
  for (const w of cmds) {
    if (w === 'look' || w === 'options') continue;
    if (s.phase !== 'player') break;
    const r = command(s, w);
    said.push(`> ${w}\n  ${r.said}`);
    if (!r.action) break;
    s = after(r.action, r.state);
    seat.actions.push(r.action);
  }
  writeFileSync(file, JSON.stringify(seat));
  if (said.length) console.log(said.join('\n'));
  if (s.phase === 'player') {
    const text = `\n${viewText(s)}\n\nOptions:\n${optionsText(s)}`;
    console.log(plant.hooks?.shown ? plant.hooks.shown(text) : text);
  } else
    console.log(
      `\nThe fight is over: you ${s.phase === 'won' ? 'won' : 'lost'} in round ${s.round}.`,
    );
}
