/**
 * The playtest inbox, from the repo's side (BL-138, PL-12 and PL-14).
 *
 *   node --experimental-strip-types scripts/playtest/inbox.ts init
 *   node --experimental-strip-types scripts/playtest/inbox.ts pull
 *   node --experimental-strip-types scripts/playtest/inbox.ts clean <commit> --done <id,…> [--keep <id,…>]
 *
 * `pull` copies the complete notes to `playtest-inbox/` and prints what it found. `clean` replaces
 * the branch with one new commit that holds what is left, so processed notes leave its history.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkNote, isNoteId } from '../../src/app/playtest/note.ts';

const BRANCH = 'playtest-inbox';
const INBOX = 'playtest/inbox';
const KEPT = 'playtest/kept';
const OUT = 'playtest-inbox';
/** Bigger than the game ever sends, so anything over it is not one of ours. */
const FILE_MAX = 5_000_000;
const TRIES = 3;

const README = `# Playtest inbox

Notes sent from the game while playing. This branch is never merged and nothing deploys from it.

- \`playtest/inbox/<id>/\`: one note. A folder without \`note.json\` is still arriving.
- \`playtest/kept/\`: pictures words could not replace.

Triage turns the notes into \`docs/feedback/playtest.md\` on \`main\` and then empties the inbox.
How: \`.claude/skills/triage-playtest/SKILL.md\` on \`main\`.
`;

type Env = Record<string, string>;

function git(args: string[], opts: { env?: Env; input?: string } = {}): Buffer {
  return execFileSync('git', args, {
    env: { ...process.env, ...opts.env },
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
    ...(opts.input === undefined ? {} : { input: opts.input }),
  });
}
const text = (args: string[], opts?: { env?: Env; input?: string }): string =>
  git(args, opts).toString().trim();

/** The branch as it is on GitHub now. */
function fetchTip(): string {
  git(['fetch', '--quiet', '--no-tags', 'origin', `refs/heads/${BRANCH}`]);
  return text(['rev-parse', 'FETCH_HEAD']);
}

interface Entry {
  path: string;
  size: number;
}

function filesIn(commit: string): Entry[] {
  const out = text(['ls-tree', '-r', '-l', '-z', commit, 'playtest/']);
  return out
    .split('\0')
    .filter((line) => line !== '')
    .map((line) => {
      const [meta = '', path = ''] = line.split('\t');
      return { path, size: Number(meta.trim().split(/\s+/)[3]) };
    });
}

function foldersIn(files: readonly Entry[]): Map<string, Entry[]> {
  const folders = new Map<string, Entry[]>();
  for (const file of files) {
    const [, id] = new RegExp(`^${INBOX}/([^/]+)/`).exec(file.path) ?? [];
    if (id) folders.set(id, [...(folders.get(id) ?? []), file]);
  }
  return folders;
}

function pull(): void {
  const commit = fetchTip();
  rmSync(OUT, { recursive: true, force: true });
  const report: Record<string, unknown>[] = [];
  const arriving: string[] = [];
  for (const [id, files] of [...foldersIn(filesIn(commit))].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!files.some((f) => f.path.endsWith('/note.json'))) {
      arriving.push(id);
      continue;
    }
    const problems: string[] = [];
    if (!isNoteId(id)) problems.push('the folder is not named like a note');
    if (files.some((f) => f.size > FILE_MAX)) problems.push('a file is too big');
    if (problems.length === 0) {
      mkdirSync(join(OUT, id), { recursive: true });
      for (const name of ['shot.jpg', 'marked.jpg', 'note.json']) {
        const path = `${INBOX}/${id}/${name}`;
        if (files.some((f) => f.path === path)) {
          writeFileSync(join(OUT, id, name), git(['cat-file', 'blob', `${commit}:${path}`]));
        }
      }
      problems.push(
        ...problemsOf(git(['cat-file', 'blob', `${commit}:${INBOX}/${id}/note.json`]), id),
      );
    }
    report.push({
      id,
      ok: problems.length === 0,
      ...(problems.length > 0 && { problems }),
      files: files.map((f) => f.path.split('/').at(-1)),
    });
  }
  console.log(JSON.stringify({ commit, notes: report, arriving }, null, 2));
}

function problemsOf(raw: Buffer, id: string): string[] {
  try {
    const checked = checkNote(JSON.parse(raw.toString()));
    if (!checked.ok) return checked.problems;
    return checked.note.id === id ? [] : ['the note names another folder'];
  } catch {
    return ['note.json is not JSON'];
  }
}

/** Builds a commit without a parent from `change`, applied to `from`'s files in a throwaway index. */
function freshCommit(from: string | null, message: string, change: (env: Env) => void): string {
  const dir = mkdtempSync(join(tmpdir(), 'playtest-inbox-'));
  const env = { GIT_INDEX_FILE: join(dir, 'index') };
  try {
    git(from ? ['read-tree', from] : ['read-tree', '--empty'], { env });
    change(env);
    return text(['commit-tree', text(['write-tree'], { env }), '-m', message]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const addFile = (env: Env, path: string, blob: string): void => {
  git(['update-index', '--add', '--cacheinfo', `100644,${blob},${path}`], { env });
};
const blobOf = (content: string): string =>
  text(['hash-object', '-w', '--stdin'], { input: content });

/** Pushes only over the commit we saw (`seen`), or only when there is no branch yet (null). */
function push(commit: string, seen: string | null): boolean {
  try {
    git([
      'push',
      '--quiet',
      `--force-with-lease=refs/heads/${BRANCH}:${seen ?? ''}`,
      'origin',
      `${commit}:refs/heads/${BRANCH}`,
    ]);
    return true;
  } catch (e) {
    const why = String((e as { stderr?: unknown }).stderr);
    if (why.includes('stale info')) return false;
    throw new Error(why.trim());
  }
}

function init(): void {
  if (text(['ls-remote', '--heads', 'origin', BRANCH]) !== '') {
    console.log(`${BRANCH} is there already`);
    return;
  }
  const commit = freshCommit(null, 'chore: empty playtest inbox', (env) => {
    addFile(env, 'README.md', blobOf(README));
    addFile(env, `${INBOX}/.gitkeep`, blobOf(''));
  });
  if (!push(commit, null)) throw new Error(`${BRANCH} appeared meanwhile`);
  console.log(commit);
}

function clean(seen: string, done: readonly string[], keep: readonly string[]): void {
  const gone = [...done, ...keep];
  const bad = gone.find((id) => !isNoteId(id));
  if (bad !== undefined || gone.length === 0)
    throw new Error(`not a note: ${bad ?? '(none given)'}`);
  for (let tries = 1; tries <= TRIES; tries++) {
    const tip = fetchTip();
    if (tip !== seen)
      console.log(`The branch moved on from ${seen.slice(0, 7)}: newer notes stay.`);
    const files = filesIn(tip);
    const commit = freshCommit(
      tip,
      `chore: inbox after triage (${gone.length} processed)`,
      (env) => {
        for (const { path } of files) {
          const [, id, name] = new RegExp(`^${INBOX}/([^/]+)/(.+)$`).exec(path) ?? [];
          if (!id || !name || !gone.includes(id)) continue;
          if (keep.includes(id)) {
            addFile(env, `${KEPT}/${id}/${name}`, text(['rev-parse', `${tip}:${path}`]));
          }
          git(['update-index', '--force-remove', path], { env });
        }
        addFile(env, `${INBOX}/.gitkeep`, blobOf(''));
      },
    );
    if (push(commit, tip)) {
      const left = [...foldersIn(filesIn(commit)).keys()].filter((id) => id !== '.gitkeep');
      console.log(JSON.stringify({ commit, left }, null, 2));
      return;
    }
  }
  throw new Error('new notes keep arriving; try again in a minute');
}

const listed = (args: readonly string[], flag: string): string[] => {
  const at = args.indexOf(flag);
  return at < 0 ? [] : (args[at + 1] ?? '').split(',').filter((id) => id !== '');
};

const [command, ...rest] = process.argv.slice(2);
if (command === 'init') init();
else if (command === 'pull') pull();
else if (command === 'clean' && rest[0])
  clean(rest[0], listed(rest, '--done'), listed(rest, '--keep'));
else {
  console.error('usage: inbox.ts init | pull | clean <commit> --done <id,…> [--keep <id,…>]');
  process.exit(1);
}
