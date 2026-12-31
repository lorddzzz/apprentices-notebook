import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { type DistrictId, encountersOf } from '$data';
import { SAVE_KEY, saveText } from '../src/app/save';
import { diffRooms, type RoomCard } from './cards';
import { checkCarried, makeCarried } from './carry';
import { compare, type Watched } from './compare';
import { fitIn, siblingsOf } from './fit';
import { SETS } from './plantIndex';
import {
  DISTRICTS_OPEN,
  type LoadoutId,
  ordinaryRooms,
  roomFrom,
  roomKey,
  roomName,
  saveAt,
} from './room';
import { DAY_CREW, watchAll } from './run';
import { line, scorePlants, tally, verdictLine } from './score';

export const flag = (args: string[], name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? (args[i + 1] ?? fallback) : fallback;
};
export function save(path: string, data: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof data === 'string' ? data : JSON.stringify(data));
}

async function score(args: string[]): Promise<void> {
  const set = SETS[flag(args, 'set', 'tuning')];
  if (!set) throw new Error(`No such set. Try: ${Object.keys(SETS).join(', ')}`);
  const crew = { ...DAY_CREW, seeds: Number(flag(args, 'seeds', String(DAY_CREW.seeds))) };
  const rooms = flag(args, 'rooms', set.rooms.join(',')).split(',');
  const verdicts = await scorePlants(
    set.plants,
    rooms,
    flag(args, 'loadout', 'starter') as LoadoutId,
    crew,
  );
  const rows = [...verdicts.map(verdictLine), ...tally(verdicts)];
  const out = flag(args, 'out', '');
  if (out) save(out, verdicts);
  console.log(rows.join('\n'));
}

/** Every ordinary room of this build, so two builds can be compared by room name. */
function rooms(args: string[]): void {
  const cards = DISTRICTS_OPEN.flatMap((d) =>
    ordinaryRooms(d).map((r) => ({
      key: roomKey(r),
      name: roomName(r),
      layout: encountersOf(d)[r.room]?.variants[r.layout]?.layout ?? '',
    })),
  );
  const out = flag(args, 'out', '');
  if (out) save(out, cards);
  else console.log(cards.map((c) => `${c.key} ${c.name}`).join('\n'));
}

/** Saves that stand at the door of each room, so a browser can open the real game there. */
function saves(args: string[]): void {
  const keys = flag(args, 'rooms', '').split(',').filter(Boolean);
  const rows = keys.map((k) => {
    const ref = roomFrom(k);
    return { room: k, name: roomName(ref), text: saveText(saveAt(ref)) };
  });
  save(flag(args, 'out', 'saves.json'), { slot: SAVE_KEY, rooms: rows });
}

/** Fights in progress: made by the old build (`--out`), opened by the new one (`--in`, `--out`). */
function carry(args: string[]): void {
  const from = flag(args, 'in', '');
  save(flag(args, 'out', 'carry.json'), from ? checkCarried(from) : makeCarried());
}

/** Plays rooms and stores what was seen. */
async function watch(args: string[]): Promise<void> {
  const keys = flag(args, 'rooms', '').split(',').filter(Boolean);
  const loadout = flag(args, 'loadout', 'starter') as LoadoutId;
  const crew = {
    ...DAY_CREW,
    seeds: Number(flag(args, 'seeds', String(DAY_CREW.seeds))),
    firstSeed: Number(flag(args, 'from', '1')),
  };
  const seen = await watchAll(
    keys.map((k) => ({ plant: 'none', ref: roomFrom(k), loadout })),
    crew,
  );
  save(flag(args, 'out', 'watch.json'), Object.fromEntries(seen.map((w) => [w.key, w])));
}

/** Reads the rooms and fights of two builds and says what changed for the players. */
function compareCmd(args: string[]): void {
  const read = (name: string) => JSON.parse(readFileSync(flag(args, name, ''), 'utf8'));
  const cards = read('before-rooms') as RoomCard[];
  const diff = diffRooms(cards, read('after-rooms'));
  const loadout = flag(args, 'loadout', 'starter');
  const watched = (b: string, a: string) => ({
    before: read(b) as Watched,
    after: read(a) as Watched,
  });
  const second = flag(args, 'before2', '') ? watched('before2', 'after2') : null;
  save(
    flag(args, 'out', 'compare.json'),
    compare(diff, loadout, watched('before', 'after'), second, cards),
  );
}

/**
 * Looks at the game as it is: rooms that stand out from their siblings, and HP lost to things the
 * screen did not mark as a danger.
 */
async function audit(args: string[]): Promise<void> {
  const districts = flag(args, 'district', DISTRICTS_OPEN.join(',')).split(',') as DistrictId[];
  const loadout = flag(args, 'loadout', 'starter') as LoadoutId;
  const crew = { ...DAY_CREW, seeds: Number(flag(args, 'seeds', '16')) };
  const refs = districts.flatMap(ordinaryRooms);
  const seen = await watchAll(
    refs.map((ref) => ({ plant: 'none', ref, loadout })),
    crew,
  );
  const by = new Map(seen.map((w) => [w.key, w]));
  const rows: string[] = [];
  refs.forEach((ref) => {
    const me = by.get(roomKey(ref));
    const near = siblingsOf(ref).flatMap((s) => {
      const before = by.get(roomKey(s));
      return before && me ? [{ first: { before, after: me } }] : [];
    });
    if (!me) return;
    const found = near.length > 1 ? fitIn(near) : [];
    const shocks = new Map<string, number>();
    for (const s of me.sessions)
      if (!s.trick && s.who !== 'sitter')
        for (const f of s.fights)
          for (const x of f.surprises) shocks.set(x, (shocks.get(x) ?? 0) + 1);
    const top = [...shocks].sort((a, b) => b[1] - a[1]).slice(0, 4);
    rows.push(
      `${me.key} ${roomName(ref)}: ${found.map(line).join(' ') || 'fits'}${top.length ? ` | unmarked: ${top.map(([k, n]) => `${k} x${n}`).join(', ')}` : ''}`,
    );
  });
  const out = flag(args, 'out', '');
  if (out) save(out, seen);
  console.log(rows.join('\n'));
}

export async function main(args: string[]): Promise<void> {
  const [cmd, ...rest] = args;
  if (cmd === 'score') return score(rest);
  if (cmd === 'rooms') return rooms(rest);
  if (cmd === 'watch') return watch(rest);
  if (cmd === 'saves') return saves(rest);
  if (cmd === 'carry') return carry(rest);
  if (cmd === 'compare') return compareCmd(rest);
  if (cmd === 'audit') return audit(rest);
  console.log('studio score --set tuning|held [--loadout starter|mid] [--seeds n] [--out file]');
}
