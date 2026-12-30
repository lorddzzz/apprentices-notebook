/** What a night's builder may touch, and the signs that it made its own exam easier. */
export interface Rules {
  allow: string[];
  /** Always wins over `allow`. */
  deny: string[];
}
export const RULES: Rules = {
  allow: ['src/', 'tests/', 'docs/', 'DESIGN.md', 'TECH.md'],
  deny: [
    'studio/',
    'tests/studio/',
    '.github/',
    '.claude/',
    'scripts/',
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'vite.config.ts',
    'tsconfig.json',
    'biome.json',
    'AGENTS.md',
    'CLAUDE.md',
  ],
};
export interface Change {
  path: string;
  /** Git's letter: A added, M modified, D deleted, R renamed. */
  how: string;
  /** Added and removed lines, without the diff marks. */
  plus: string[];
  minus: string[];
}
export interface GuardResult {
  /** Things that stop the round. */
  stop: string[];
  /** Things he should know about, but that can be right. */
  tell: string[];
}

const OFF =
  /\b(?:it|test|describe)\s*\.\s*(?:skip|only|todo|fails|skipIf|runIf)\b|\bx(?:it|describe)\s*\(/;
const CASE = /^\s*(?:it|test)(?:\.each\b.*)?\s*\(/;

export function guard(changes: readonly Change[], rules: Rules = RULES): GuardResult {
  const stop: string[] = [];
  const tell: string[] = [];
  let recorded = 0;
  if (changes.length === 0) stop.push('Nothing was changed.');
  for (const c of changes) {
    if (rules.deny.some((d) => c.path === d || (d.endsWith('/') && c.path.startsWith(d))))
      stop.push(`${c.path} is off limits at night.`);
    else if (!rules.allow.some((a) => c.path.startsWith(a)))
      stop.push(`${c.path} is outside the folders a night may change.`);
    if (/^src\/(engine|app)\/.*(?<!\.svelte)$/.test(c.path) && c.how !== 'A')
      tell.push(`${c.path}: shared game code changed, ${c.plus.length + c.minus.length} lines.`);
    if (!c.path.startsWith('tests/')) continue;
    if (c.path.startsWith('tests/fixtures/') && c.how.startsWith('M')) {
      recorded++;
      continue;
    }
    if (c.how.startsWith('D')) stop.push(`${c.path} was deleted.`);
    if (c.plus.some((l) => OFF.test(l))) stop.push(`${c.path} switches a test off.`);
    const gone =
      c.minus.filter((l) => CASE.test(l)).length - c.plus.filter((l) => CASE.test(l)).length;
    if (gone > 0) stop.push(`${c.path} has ${gone} fewer tests.`);
    if (c.how.startsWith('M') && c.minus.length > 0)
      tell.push(`${c.path}: ${c.minus.length} old test lines changed.`);
  }
  if (recorded)
    tell.push(
      `${recorded} recorded fight${recorded === 1 ? ' was' : 's were'} recorded again, so ${recorded === 1 ? 'it no longer shows' : 'they no longer show'} that old trips replay the same.`,
    );
  return { stop, tell };
}

/** Reads `git diff --no-renames --name-status` and `git diff --unified=0`. */
export function readDiff(names: string, patch: string): Change[] {
  const out = names
    .split('\n')
    .filter(Boolean)
    .map((l): Change => {
      const [how = '', ...paths] = l.split('\t');
      return { how, path: paths.at(-1) ?? '', plus: [], minus: [] };
    });
  let at: Change | undefined;
  for (const l of patch.split('\n')) {
    if (l.startsWith('diff --git ')) at = out.find((c) => l.endsWith(` b/${c.path}`));
    else if (l.startsWith('+++ ') || l.startsWith('--- ')) continue;
    else if (l.startsWith('+')) at?.plus.push(l.slice(1));
    else if (l.startsWith('-')) at?.minus.push(l.slice(1));
  }
  return out;
}
