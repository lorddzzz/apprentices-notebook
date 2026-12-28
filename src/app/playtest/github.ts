/**
 * Sending a note's files to the inbox branch (BL-138, PL-11), one GitHub "create file" call each.
 * `fetch` is injected, so tests run against a pretend GitHub.
 */
import { noteId } from './note';

export const REPO = 'lorddzzz/apprentices-notebook';
export const INBOX_BRANCH = 'playtest-inbox';
export const INBOX_DIR = 'playtest/inbox';

const TIMEOUT_MS = 60_000;
/** Two writes at once collide on the branch; GitHub asks to try again. */
const CONFLICT_TRIES = 5;

export type SendResult =
  | 'arrived'
  /** No connection, or GitHub is having trouble: try again later. */
  | 'later'
  /** GitHub does not accept the key. */
  | 'refused'
  /** The key works but can't write to the inbox. */
  | 'unreachable';

export interface GitHubDeps {
  fetch: typeof fetch;
  wait(ms: number): Promise<void>;
  random?: () => number;
}

export function base64(bytes: Uint8Array): string {
  let text = '';
  // In pieces: one call with every byte as an argument overflows the stack.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(text);
}

interface Reply {
  status: number;
  body: unknown;
  limited: boolean;
}

async function call(
  deps: GitHubDeps,
  key: string,
  method: 'PUT' | 'DELETE',
  path: string,
  body: Record<string, string>,
): Promise<Reply | null> {
  try {
    const res = await deps.fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${key}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({ ...body, branch: INBOX_BRANCH }),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return {
      status: res.status,
      body: await res.json().catch(() => null),
      limited: res.headers.get('x-ratelimit-remaining') === '0' || res.headers.has('retry-after'),
    };
  } catch {
    return null;
  }
}

function verdict(reply: Reply | null): SendResult {
  if (reply === null) return 'later';
  const { status, limited } = reply;
  if (status === 200 || status === 201) return 'arrived';
  if (status === 401) return 'refused';
  if (status === 429 || status >= 500 || status === 408 || status === 409) return 'later';
  if (status === 403) return limited ? 'later' : 'unreachable';
  // Creating a file that is there already asks for its old version: an earlier send got through.
  if (status === 422 && /\bsha\b/.test(JSON.stringify(reply.body))) return 'arrived';
  return 'unreachable';
}

async function put(
  deps: GitHubDeps,
  key: string,
  path: string,
  content: Uint8Array,
  message: string,
): Promise<{ result: SendResult; reply: Reply | null }> {
  const body = { message, content: base64(content) };
  const random = deps.random ?? Math.random;
  for (let tries = 1; ; tries++) {
    const reply = await call(deps, key, 'PUT', path, body);
    if (reply?.status !== 409 || tries === CONFLICT_TRIES) return { result: verdict(reply), reply };
    await deps.wait(300 * 2 ** (tries - 1) * (0.5 + random()));
  }
}

export async function sendFile(
  deps: GitHubDeps,
  key: string,
  id: string,
  file: string,
  content: Uint8Array,
): Promise<SendResult> {
  const path = `${INBOX_DIR}/${id}/${file}`;
  return (await put(deps, key, path, content, `note: ${id} ${file}`)).result;
}

/** Writes a small file to the inbox branch and takes it away again. */
export async function testKey(deps: GitHubDeps, key: string): Promise<SendResult> {
  const path = `playtest/check/${noteId(new Date(), deps.random)}.txt`;
  const text = new TextEncoder().encode('A key test from the game.\n');
  const { result, reply } = await put(deps, key, path, text, 'note: key test');
  const sha = (reply?.body as { content?: { sha?: unknown } } | null)?.content?.sha;
  if (result === 'arrived' && typeof sha === 'string') {
    await call(deps, key, 'DELETE', path, { message: 'note: key test done', sha });
  }
  return result;
}
