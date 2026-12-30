import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import type { RoomWatch } from './judge';
import { PLANTS_BY_ID } from './plantIndex';
import type { PlayerId } from './players';
import { type LoadoutId, openRoom, type RoomRef, roomKey } from './room';
import { type FightRecord, type Session, tricksIn, watchRoom } from './watch';

/** One room under one version of the rules, for one player and some seeds. */
export interface Job {
  plant: string;
  ref: RoomRef;
  loadout: LoadoutId;
  who: PlayerId;
  trick?: string;
  seeds: number[];
}

function doJob(j: Job): FightRecord[] {
  const plant = PLANTS_BY_ID.get(j.plant);
  if (!plant) throw new Error(`No plant ${j.plant}`);
  const undo = plant.apply(j.ref);
  try {
    return watchRoom(j.ref, j.loadout, j.who, j.seeds, plant.hooks ?? {}, j.trick).fights;
  } finally {
    undo();
  }
}

export function serveWorker(): void {
  parentPort?.on('message', (m: { i: number; job: Job }) => {
    parentPort?.postMessage({ i: m.i, fights: doJob(m.job) });
  });
}

/** Runs jobs on every core. Results come back in job order, so a run never depends on timing. */
export async function runJobs(
  jobs: readonly Job[],
  onTick?: (done: number, of: number) => void,
): Promise<FightRecord[][]> {
  const out: FightRecord[][] = new Array(jobs.length);
  let next = 0;
  let done = 0;
  const n = Math.min(
    jobs.length,
    Math.max(1, Number(process.env.STUDIO_CORES) || availableParallelism()),
  );
  await Promise.all(
    Array.from(
      { length: n },
      () =>
        new Promise<void>((ok, no) => {
          const w = new Worker(process.argv[1] as string);
          const feed = (): void => {
            const i = next++;
            const job = jobs[i];
            if (!job) {
              void w.terminate();
              ok();
              return;
            }
            w.postMessage({ i, job });
          };
          w.on('message', (m: { i: number; fights: FightRecord[] }) => {
            out[m.i] = m.fights;
            onTick?.(++done, jobs.length);
            feed();
          });
          w.on('error', no);
          feed();
        }),
    ),
  );
  return out;
}

export interface Ask {
  plant: string;
  ref: RoomRef;
  loadout: LoadoutId;
}
export interface Crew {
  /** Seeds per player. */
  seeds: number;
  who: readonly PlayerId[];
  trickSeeds: number;
  firstSeed?: number;
}
export const DAY_CREW: Crew = {
  seeds: 24,
  who: ['novice', 'greedy', 'careful', 'tinkerer', 'sitter'],
  trickSeeds: 8,
};

/** Plays each asked room with the whole crew. */
export async function watchAll(
  asks: readonly Ask[],
  crew: Crew,
  onTick?: (done: number, of: number) => void,
): Promise<RoomWatch[]> {
  const jobs: Job[] = [];
  const where: number[] = [];
  const from = crew.firstSeed ?? 1;
  const span = (n: number, chunk: number): number[][] => {
    const all = Array.from({ length: n }, (_, i) => from + i);
    return Array.from({ length: Math.ceil(n / chunk) }, (_, i) =>
      all.slice(i * chunk, (i + 1) * chunk),
    );
  };
  asks.forEach((a, k) => {
    const add = (who: PlayerId, seeds: number[], trick?: string): void => {
      jobs.push({ ...a, who, seeds, ...(trick ? { trick } : {}) });
      where.push(k);
    };
    for (const who of crew.who) for (const seeds of span(crew.seeds, 8)) add(who, seeds);
    if (crew.trickSeeds > 0) {
      let tricks: string[] = [];
      try {
        tricks = tricksIn(openRoom(a.ref, from, a.loadout));
      } catch {
        // An unplayable room shows up as crashes in the fights themselves.
      }
      for (const t of tricks)
        for (const seeds of span(crew.trickSeeds, 8)) add('onetrick', seeds, t);
    }
  });
  const res = await runJobs(jobs, onTick);
  if (crew.trickSeeds > 0) {
    // Eight fights find the promising single acts; only those get enough to be sure of.
    const extra: Job[] = [];
    const place: number[] = [];
    asks.forEach((_, k) => {
      jobs
        .map((j, i) => ({ j, k: where[i], f: res[i] ?? [] }))
        .filter(
          (x) => x.k === k && x.j.trick && x.f.filter((f) => f.won).length >= 0.7 * x.f.length,
        )
        .map((x) => ({
          j: x.j,
          n: x.f.reduce((n, f) => n + (f.won ? f.rounds : 20), 0) / x.f.length,
        }))
        .sort((x, y) => x.n - y.n)
        .slice(0, 3)
        .forEach(({ j }) => {
          extra.push({
            ...j,
            seeds: Array.from({ length: 16 }, (_, i) => from + crew.trickSeeds + i),
          });
          place.push(k);
        });
    });
    res.push(...(await runJobs(extra)));
    jobs.push(...extra);
    where.push(...place);
  }
  const rooms: RoomWatch[] = asks.map((a) => ({ key: roomKey(a.ref), sessions: [] }));
  jobs.forEach((j, i) => {
    const room = rooms[where[i] as number] as RoomWatch;
    const s: Session | undefined = room.sessions.find(
      (x) => x.who === j.who && x.trick === j.trick,
    );
    if (s) s.fights.push(...(res[i] ?? []));
    else
      room.sessions.push({
        ref: j.ref,
        loadout: j.loadout,
        who: j.who,
        ...(j.trick ? { trick: j.trick } : {}),
        fights: [...(res[i] ?? [])],
      });
  });
  return rooms;
}
export const isWorker = !isMainThread;
