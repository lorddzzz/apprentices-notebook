import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Carry } from './carry.ts';
import type { Numbers, RoomVerdict } from './compare.ts';
import type { Evidence } from './judge.ts';
import type { Night, Round } from './night.ts';

const SAY: Record<string, string> = {
  broken: 'does not finish or crashes',
  harder: 'is harder than it was, or than its siblings',
  easier: 'is easier',
  slog: 'takes longer without more happening',
  nothingToDo: 'leaves turns with nothing useful to do',
  fewerChoices: 'offers fewer good choices',
  oneAnswer: 'is won by repeating one action',
  flatChemistry: 'sets off fewer chain reactions',
  unfair: 'hurts apprentices whose card showed no danger',
};
/** What each number means; a leading % is a share. */
const MEANS: Record<string, string> = {
  won: '%fights won',
  hurt: '%health lost',
  danger: '%health at risk from just ending the turn',
  low: '%lowest health',
  threat: '%rounds under attack',
  quiet: '%rounds in which nobody got hurt',
  idle: '%turns with nothing useful to do',
  top: '%actions that were the same one',
  repeat: '%turns that repeat the last one',
  rivals: 'good choices per turn',
  chains: 'chain reactions per round',
  rounds: 'rounds',
  work: 'actions needed',
  unwarned: 'health lost while the card showed no danger',
  unexplained: 'moves or wounds nothing explains',
  edge: 'extra rounds needed when only one action is ever used',
};
export function sayEvidence(e: { who: string; metric: string; before: number; after: number }) {
  const m = MEANS[e.metric] ?? e.metric;
  const n = (v: number): string => (m.startsWith('%') ? `${Math.round(v * 100)}%` : v.toFixed(1));
  return `${e.who} player, ${m.replace(/^%/, '')}: ${n(e.before)} to ${n(e.after)}`;
}
export const sayFinding = (what: string): string => SAY[what] ?? what;

/** What the players did, for the lines that say what a room is about. */
const SAW: Record<string, string> = {
  conducted: 'Current ran through metal',
  jarSealed: 'A jar was sealed',
  jarOpened: 'A jar was opened',
  crush: 'Something was slammed into something',
  dropped: 'Someone fell',
  stunned: 'A foe was stunned',
};
interface Notes {
  built?: string;
  decisions?: { question: string; pick: string; other: string; why: string }[];
  unsure?: string[];
}
const notesOf = (dir: string, round: number | null): Notes => {
  try {
    return JSON.parse(readFileSync(join(dir, 'out', `notes-${round}.json`), 'utf8')) as Notes;
  } catch {
    return {};
  }
};

const HEAD: Record<Night['outcome'], string> = {
  running: 'Still working',
  ready: 'Ready to try',
  weak: 'Works, but the players still complain',
  failed: 'Nothing to try this morning',
};
const range = (v: number[], digits = 0): string => {
  const lo = Math.min(...v).toFixed(digits);
  const hi = Math.max(...v).toFixed(digits);
  return lo === hi ? lo : `${lo} to ${hi}`;
};
const pct = (n: Numbers[], k: 'won' | 'hurt'): string => `${range(n.map((x) => x[k] * 100))}%`;

/** One room in one or two sentences, from numbers only. */
export function roomLine(v: readonly RoomVerdict[]): string {
  const [a] = v;
  if (!a) return '';
  const n = a.now;
  const t = a.old;
  const than = a.how === 'added' ? 'the other rooms at that depth' : 'before';
  let facts = `Won ${pct(n, 'won')}, in ${range(
    n.map((x) => x.rounds),
    1,
  )} rounds (${than}: ${pct(t, 'won')}, ${range(
    t.map((x) => x.rounds),
    1,
  )}).`;
  const said = v.flatMap((x) =>
    x.found.map(
      (f) => `${sayFinding(f.what)}${x.loadout === 'mid' ? ' with two-spell pages' : ''}`,
    ),
  );
  if (a.twin) said.push(`is almost the same board as ${a.twin.name}`);
  const about = a.about
    .filter((x) => SAW[x.what])
    .slice(0, 2)
    .map(
      (x) =>
        `${SAW[x.what]} in ${Math.round(x.now * 100)}% of fights (${than}: ${Math.round(x.old * 100)}%)`,
    );
  if (about.length) facts = `${facts} ${about.join('; ')}.`;
  const better = [...new Set(v.flatMap((x) => x.better.map((f) => sayFinding(f.what))))];
  if (better.length) facts = `${facts} Fixed: it no longer ${better.join(', or ')}.`;
  return `${facts} ${said.length ? `Players say it ${[...new Set(said)].join(', and ')}.` : 'No complaints.'}`;
}

function group(r: Round | undefined): RoomVerdict[][] {
  const by = new Map<string, RoomVerdict[]>();
  for (const v of r?.verdicts ?? []) by.set(v.key, [...(by.get(v.key) ?? []), v]);
  return [...by.values()];
}

/** Untouched rooms are only worth a line each when something is wrong in them. */
function sumUp(rooms: readonly RoomVerdict[][]): string[] {
  const calm = rooms.filter((v) => v.every((x) => x.how === 'rules' && !x.found.length));
  const plain = calm.filter((v) => v.every((x) => !x.better.length));
  const fixes = new Map<string, { rooms: Set<string>; worst: Evidence; at: string }>();
  for (const v of calm.flat())
    for (const f of v.better) {
      const e = f.evidence[0];
      if (!e) continue;
      // Judged with the sides swapped, so the old game is on the "after" side.
      const worst = { ...e, before: e.after, after: e.before };
      const was = fixes.get(f.what);
      const bigger = !was || worst.before - worst.after > was.worst.before - was.worst.after;
      fixes.set(f.what, {
        rooms: new Set([...(was?.rooms ?? []), v.name]),
        worst: bigger ? worst : was.worst,
        at: bigger ? v.name : was.at,
      });
    }
  return [
    ...[...fixes].map(([what, x]) => {
      const n = x.rooms.size;
      return `Fixed in ${n} untouched room${n === 1 ? '' : 's'}: the old game ${sayFinding(what)}. Most in ${x.at} (${sayEvidence(x.worst)} per fight).`;
    }),
    ...(plain.length
      ? [
          `${plain.length} other room${plain.length === 1 ? '' : 's'} nobody touched play${plain.length === 1 ? 's' : ''} as before.`,
        ]
      : []),
  ];
}

/** What an update does to a fight someone left open. The game starts it over by itself. */
function carryLine(c: Carry | undefined): string[] {
  if (!c) return [];
  if (!c.restart.length) return [`All ${c.fights} fights saved in the old game open as they were.`];
  const where = [...new Set(c.restart.map((x) => x.split('/')[0]))].join(', ');
  return [
    `${c.restart.length} of ${c.fights} fights saved in the old game start over after the update (${where}). None is lost.`,
  ];
}

const bare = (s: string): string => s.trim().replace(/\.$/, '');
const FIXED_LIMITS = [
  'Whether it is fun, and how it looks and feels on your phone.',
  'Boss rooms, whole trips and other parties: the players only play single rooms with one pair.',
];

export interface Report {
  title: string;
  built: string;
  decisions: { question: string; pick: string; other: string; why: string }[];
  rooms: { name: string; how: string; line: string; v: RoomVerdict[] }[];
  /** The rooms that need no line of their own. */
  rest: string[];
  history: string[];
  tell: string[];
  unsure: string[];
  foot: string;
  branch: string;
  /** Pictures of the real screen, as data addresses, so the report stays one file. */
  looks: { room: string; name: string; src: string }[];
}

export function reportOf(n: Night, notes: Notes, dir = ''): Report {
  const r = n.rounds.find((x) => x.n === n.best);
  const fights = group(r).reduce((k, v) => k + v.length, 0);
  return {
    title: HEAD[n.outcome],
    built:
      n.outcome === 'failed'
        ? (n.why.split('\n')[0] ?? '').replace(/:$/, '.')
        : (notes.built ?? 'The builder left no summary.'),
    decisions: (n.outcome === 'failed' ? [] : (notes.decisions ?? [])).slice(0, 3).map((d) => ({
      ...d,
      pick: bare(d.pick),
      other: bare(d.other),
    })),
    rest: [...sumUp(group(r)), ...carryLine(r?.carry)],
    rooms: group(r)
      .filter((v) => v.some((x) => x.how !== 'rules' || x.found.length > 0))
      .map((v) => ({
        name: v[0]?.name ?? '',
        how:
          v[0]?.how === 'added'
            ? 'new room'
            : v[0]?.how === 'changed'
              ? 'changed room'
              : 'same room, new rules',
        line: roomLine(v),
        v,
      })),
    history: n.rounds
      .filter((x) => x.sentBack.length > 0)
      .map(
        (x) =>
          `Round ${x.n} came back: ${(x.sentBack[0] ?? '').split('\n')[0]?.replace(/:$/, '')}${x.sentBack.length > 1 ? ` (and ${x.sentBack.length - 1} more)` : ''}`,
      ),
    tell: r?.tell ?? [],
    unsure:
      n.outcome === 'failed'
        ? []
        : [
            ...(notes.unsure ?? []),
            ...(r?.looks ? [] : ['The real screen: this machine has no browser to open it in.']),
            ...FIXED_LIMITS,
          ],
    foot: `${n.rounds.length} round${n.rounds.length === 1 ? '' : 's'}, ${fights} room tests${r ? `, checks passed: ${r.checks.map((c) => c.name).join(', ')}` : ''}. ${Math.round(n.agentMinutes)} min building, ${Math.round(n.rounds.reduce((k, x) => k + x.minutes, 0) - n.agentMinutes)} min checking.`,
    branch: n.branch,
    looks: (r?.looks ?? []).flatMap((x) => {
      const file = join(dir, 'out', `look-${r?.n}`, x.shot ?? '');
      if (!dir || !x.shot || !existsSync(file)) return [];
      const src = `data:image/jpeg;base64,${readFileSync(file).toString('base64')}`;
      return [{ room: x.room, name: x.name, src }];
    }),
  };
}

export function asText(p: Report): string {
  const list = (title: string, l: string[]): string =>
    l.length ? `\n## ${title}\n${l.map((x) => `- ${x}`).join('\n')}\n` : '';
  return `# ${p.title}

${p.built}
${list(
  'Your call',
  p.decisions.map((d) => `**${d.question}** I built: ${d.pick}. Instead: ${d.other}. ${d.why}`),
)}${list('What the players saw', [
  ...p.rooms.map((x) => `**${x.name}** (${x.how}): ${x.line}`),
  ...p.rest,
])}${list('What was fixed on the way', p.history)}${list('Worth a look in the code', p.tell)}${list('Not checked', p.unsure)}
${p.foot} Branch \`${p.branch}\`; the live game is untouched.
`;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** What a cell starts with, in the board notation of `src/engine/notation.ts`; other letters are foes. */
const GROUND: Record<string, string> = {
  '.': '',
  o: 'oil',
  i: 'ink',
  w: 'water',
  h: 'water',
  '=': 'brass',
  '#': 'brass',
  '~': 'steam',
  '@': 'steam',
  '{': 'piece',
};
/** A small picture of a board, good enough to recognise the room. */
export function boardHtml(layout: string): string {
  const rows = layout.split('\n').map((l) => l.trim().split(/\s+/));
  const cell = (t: string): string => {
    const at = t[0] ?? '.';
    if (at === 'P') return '<i class="start">P</i>';
    const kind = GROUND[at] ?? (/[a-z]/i.test(at) && !'gl'.includes(at) ? 'foe' : 'other');
    return `<i class="${kind}">${kind === 'foe' ? at : ''}</i>`;
  };
  return `<div class="board" style="--w:${rows[0]?.length ?? 6}">${rows.map((r) => r.map(cell).join('')).join('')}</div>`;
}
const table = (v: RoomVerdict): string =>
  `<table><caption>${v.loadout === 'mid' ? 'Two-spell pages' : 'Starting pages'}</caption><tr><th>Player<th>Won<th>Rounds<th>HP lost<th>Good choices<th>Chains</tr>${v.now
    .map((x, i) => {
      const t = v.old[i];
      const c = (a: number, b: number | undefined, p: boolean): string =>
        `<td>${p ? `${Math.round(a * 100)}%` : a.toFixed(1)}<small>${b === undefined ? '' : p ? `${Math.round(b * 100)}%` : b.toFixed(1)}</small>`;
      return `<tr><td>${x.who}${c(x.won, t?.won, true)}${c(x.rounds, t?.rounds, false)}${c(x.hurt, t?.hurt, true)}${c(x.rivals, t?.rivals, false)}${c(x.chains, t?.chains, false)}</tr>`;
    })
    .join('')}</table>`;

type Pic = Report['looks'][number];
/** The play link only works when `night.ts show` serves the page, so it stays hidden otherwise. */
const picHtml = (x: Pic, title: boolean): string =>
  `<details class="pic"><summary>${title ? esc(x.name) : 'The room on the phone'}</summary><img alt="${esc(x.name)} on a phone" src="${x.src}"></details><a class="go" href="/play/${esc(x.room)}">Play this room</a>`;
const seen = (p: Report, key: string | undefined): string => {
  const x = p.looks.find((l) => l.room === key);
  return x ? picHtml(x, false) : '';
};
/** Pictures of rooms that have no card of their own. */
const strip = (p: Report): string =>
  p.looks
    .filter((l) => !p.rooms.some((x) => x.v[0]?.key === l.room))
    .map((x) => `<div class="card">${picHtml(x, true)}</div>`)
    .join('');

export function asHtml(p: Report): string {
  const sec = (title: string, body: string): string =>
    body ? `<section><h2>${title}</h2>${body}</section>` : '';
  const fold = (title: string, l: string[]): string =>
    l.length ? `<details><summary>${title} (${l.length})</summary>${ul(l)}</details>` : '';
  const ul = (l: string[]): string =>
    l.length ? `<ul>${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Night studio: ${esc(p.title)}</title>
<style>
:root{color-scheme:light dark;--bg:#f6f3ec;--card:#fffdf8;--ink:#26231e;--soft:#6b655a;--line:#ddd6c8;--accent:#8a4b1f}
@media(prefers-color-scheme:dark){:root{--bg:#191714;--card:#24211c;--ink:#eee8db;--soft:#a79f90;--line:#3b362e;--accent:#e0a070}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,sans-serif}
main{max-width:560px;margin:auto;padding:20px 16px 40px}h1{font-size:24px;line-height:1.2;margin:0 0 8px}h2{font-size:16px;margin:24px 0 8px}
p{margin:0 0 8px}ul{margin:0;padding-left:20px}li{margin:4px 0}.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;margin:0 0 8px}
.card b{display:block}.soft,small,footer{color:var(--soft)}small{display:block;font-size:12px}footer{margin-top:24px;font-size:13px;overflow-wrap:anywhere}
.room{display:flex;gap:12px;align-items:flex-start}.room>div:last-child{flex:1;min-width:0}
.board{display:grid;grid-template-columns:repeat(var(--w),16px);gap:1px;flex:none}.board i{height:16px;border-radius:3px;background:var(--line);font:600 10px/16px system-ui;text-align:center;color:#fff}
.board .foe{background:#a8322a}.board .start{background:#2f6f4f}.board .oil{background:#4a4034}.board .ink{background:#2f3f73}.board .brass{background:#b98a2e}.board .steam{background:#93a7ad}.board .water{background:#3f7fa6}.board .other{background:#77706a}.board .piece{background:none;box-shadow:inset 0 0 0 2px var(--line)}
img{display:block;width:100%;max-width:300px;border-radius:8px}.go{display:none;padding:12px;margin-top:8px;border-radius:8px;background:var(--accent);color:var(--bg);text-align:center;text-decoration:none;font-weight:600}.http .go{display:block}
details{margin-top:8px}summary{cursor:pointer;color:var(--accent);padding:10px 0}table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:12px}caption{text-align:left;font-weight:600;padding:4px 0}th,td{text-align:left;padding:4px 4px 4px 0;border-top:1px solid var(--line);vertical-align:top}th{font-weight:500;color:var(--soft)}
</style><main><h1>${esc(p.title)}</h1><p>${esc(p.built)}</p>
${sec('Your call', p.decisions.map((d) => `<div class="card"><b>${esc(d.question)}</b><p>I built: ${esc(d.pick)}</p><p class="soft">Instead: ${esc(d.other)}. ${esc(d.why)}</p></div>`).join(''))}
${sec('What the players saw', p.rooms.map((x) => `<div class="card"><div class="room">${boardHtml(x.v[0]?.layout ?? '')}<div><b>${esc(x.name)}</b><small>${x.how}</small>${esc(x.line)}</div></div>${seen(p, x.v[0]?.key)}<details><summary>The numbers</summary>${x.v.map(table).join('')}<small>Small figures: what it is held against.</small></details></div>`).join('') + ul(p.rest))}
${sec('On the phone screen', strip(p))}
${sec('Not checked', ul(p.unsure))}${fold('What was fixed on the way', p.history)}${fold('Worth a look in the code', p.tell)}
<footer>${esc(p.foot)}<br>Branch ${esc(p.branch)}. The live game is untouched.</footer></main><script>if(location.protocol!=='file:')document.documentElement.classList.add('http')</script></html>`;
}

export function writeReport(dir: string, n: Night): void {
  const p = reportOf(n, notesOf(dir, n.best), dir);
  writeFileSync(join(dir, 'report.md'), asText(p));
  writeFileSync(join(dir, 'report.html'), asHtml(p));
}
