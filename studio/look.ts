/**
 * Opens the built game in a real browser at phone size, once per touched room: a picture for the
 * report, and the faults no simulated fight can see (errors in the page, a room that never shows,
 * a screen wider than the phone). Speaks to Chrome directly, so nothing has to be installed.
 */
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

export const BASE = '/apprentices-notebook/';
const PHONE = { width: 375, height: 812, deviceScaleFactor: 2, mobile: true };

export interface Saves {
  slot: string;
  rooms: { room: string; name: string; text: string }[];
}
export interface Look {
  room: string;
  name: string;
  /** File name of the picture, next to `night.json`'s `out/`. */
  shot: string | null;
  faults: string[];
}

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};
/** Serves a built game under the same path as the live one. */
export function serve(
  dir: string,
  port = 0,
  host = '127.0.0.1',
  /** Pages of our own beside the game, by path. */
  extra: (path: string) => string | null = () => null,
): Promise<Server> {
  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
    const own = extra(path);
    if (own !== null) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(own);
      return;
    }
    if (!path.startsWith(BASE)) {
      res.writeHead(302, { location: BASE }).end();
      return;
    }
    const rel = normalize(path.slice(BASE.length) || 'index.html');
    const file = join(dir, rel);
    if (rel.startsWith('..') || !existsSync(file) || !extname(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(port, host, () => ok(server)));
}

/** Chrome or Chromium, from STUDIO_CHROME or the path; null when this machine has none. */
export function findChrome(): string | null {
  const own = process.env.STUDIO_CHROME;
  if (own) return existsSync(own) ? own : null;
  for (const name of ['google-chrome', 'chromium', 'chromium-browser', 'chrome']) {
    try {
      return execFileSync('which', [name], { encoding: 'utf8', stdio: 'pipe' }).trim();
    } catch {
      // not this one
    }
  }
  return null;
}

type Params = Record<string, unknown>;
interface Message {
  id?: number;
  method?: string;
  params?: Params;
  result?: Params;
  error?: { message: string };
  sessionId?: string;
}
const wait = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms));

class Browser {
  private last = 0;
  private open = new Map<number, (m: Message) => void>();
  private hear: ((m: Message) => void)[] = [];
  private ws: WebSocket;
  private child: ChildProcess;
  private home: string;
  private constructor(ws: WebSocket, child: ChildProcess, home: string) {
    this.ws = ws;
    this.child = child;
    this.home = home;
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(String(e.data)) as Message;
      if (m.id !== undefined) {
        this.open.get(m.id)?.(m);
        this.open.delete(m.id);
      } else for (const f of this.hear) f(m);
    });
  }

  static async start(chrome: string): Promise<Browser> {
    const home = mkdtempSync(join(tmpdir(), 'night-look-'));
    const child = spawn(
      chrome,
      [
        '--headless=new',
        '--remote-debugging-port=0',
        `--user-data-dir=${home}`,
        '--no-first-run',
        '--disable-dev-shm-usage',
        // Only our own build is opened. Chrome's sandbox can't start as root or in most containers.
        ...(process.getuid?.() === 0 ? ['--no-sandbox', '--no-zygote'] : []),
        ...(process.env.STUDIO_CHROME_ARGS ?? '').split(' ').filter(Boolean),
        'about:blank',
      ],
      { stdio: 'ignore' },
    );
    try {
      const port = join(home, 'DevToolsActivePort');
      for (let i = 0; i < 100 && !existsSync(port); i++) await wait(100);
      const [at, path] = readFileSync(port, 'utf8').split('\n');
      const ws = new WebSocket(`ws://127.0.0.1:${at}${path}`);
      await new Promise((ok, no) => {
        ws.addEventListener('open', ok);
        ws.addEventListener('error', no);
      });
      return new Browser(ws, child, home);
    } catch (e) {
      child.kill('SIGKILL');
      rmSync(home, { recursive: true, force: true });
      throw e;
    }
  }

  send(method: string, params: Params = {}, sessionId?: string): Promise<Params> {
    const id = ++this.last;
    return new Promise((ok, no) => {
      const late = setTimeout(() => no(new Error(`${method} took too long`)), 20_000);
      this.open.set(id, (m) => {
        clearTimeout(late);
        if (m.error) no(new Error(m.error.message));
        else ok(m.result ?? {});
      });
      this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  on(f: (m: Message) => void): () => void {
    this.hear.push(f);
    return () => {
      this.hear = this.hear.filter((x) => x !== f);
    };
  }

  async close(): Promise<void> {
    this.ws.close();
    const gone = new Promise((ok) => this.child.once('exit', ok));
    this.child.kill('SIGKILL');
    await Promise.race([gone, wait(3000)]);
    rmSync(this.home, { recursive: true, force: true, maxRetries: 5 });
  }
}

const BOARD = '[data-testid="board"]';
const textOf = (v: unknown): string => String(v ?? '').split('\n')[0] ?? '';

async function lookAt(
  b: Browser,
  origin: string,
  slot: string,
  r: Saves['rooms'][number],
  dir: string,
): Promise<Look> {
  const faults: string[] = [];
  const { browserContextId } = await b.send('Target.createBrowserContext');
  const { targetId } = await b.send('Target.createTarget', {
    url: 'about:blank',
    browserContextId,
  });
  const { sessionId } = await b.send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method: string, params: Params = {}) => b.send(method, params, sessionId as string);
  const off = b.on((m) => {
    if (m.sessionId !== sessionId) return;
    const p = m.params;
    if (m.method === 'Runtime.exceptionThrown') {
      const d = p?.exceptionDetails as { exception?: { description?: string }; text?: string };
      faults.push(`error on the page: ${textOf(d?.exception?.description ?? d?.text)}`);
    }
    if (m.method === 'Runtime.consoleAPICalled' && (p?.type as string) === 'error') {
      const a = (p?.args as { value?: unknown; description?: string }[] | undefined)?.[0];
      faults.push(`error in the console: ${textOf(a?.value ?? a?.description)}`);
    }
    if (m.method === 'Network.responseReceived') {
      const q = p?.response as { status: number; url: string } | undefined;
      if (q && q.status >= 400 && q.url.startsWith(origin))
        faults.push(`missing file: ${q.url.slice(origin.length + BASE.length)}`);
    }
  });
  const run = async (expression: string): Promise<unknown> => {
    const out = await page('Runtime.evaluate', { expression, returnByValue: true });
    return (out.result as { value?: unknown } | undefined)?.value;
  };
  const until = async (expression: string, ms: number): Promise<boolean> => {
    for (let t = 0; t < ms; t += 200) {
      if (await run(expression)) return true;
      await wait(200);
    }
    return false;
  };
  const file = `look-${r.room.replaceAll('/', '-')}.jpg`;
  let shot: string | null = null;
  try {
    for (const d of ['Page', 'Runtime', 'Network']) await page(`${d}.enable`);
    await page('Network.setBypassServiceWorker', { bypass: true });
    await page('Emulation.setDeviceMetricsOverride', PHONE);
    await page('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem(${JSON.stringify(slot)}, ${JSON.stringify(r.text)})`,
    });
    await page('Page.navigate', { url: `${origin}${BASE}#/trip` });
    if (await until(`!!document.querySelector('${BOARD}')`, 15_000)) await wait(2500);
    else faults.push('the room never came up on the screen');
    const wide = Number(
      await run('document.documentElement.scrollWidth - document.documentElement.clientWidth'),
    );
    if (wide > 1) faults.push(`the screen is ${wide} px wider than the phone`);
    const pic = await page('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
    writeFileSync(join(dir, file), Buffer.from(String(pic.data), 'base64'));
    shot = file;
    // One round of the real screen: end the turn and let the foes act.
    await run(
      `[...document.querySelectorAll('button')].find((x) => /end turn/i.test(x.textContent ?? ''))?.click()`,
    );
    await wait(3000);
  } catch (e) {
    faults.push(`the browser gave up: ${textOf((e as Error).message)}`);
  } finally {
    off();
    await b.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
  }
  return { room: r.room, name: r.name, shot, faults: [...new Set(faults)] };
}

/** Looks at every room in a built game. Null when there is no browser on this machine. */
export async function lookAtRooms(app: string, saves: Saves, dir: string): Promise<Look[] | null> {
  const chrome = findChrome();
  if (!chrome) return null;
  mkdirSync(dir, { recursive: true });
  const server = await serve(app);
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const b = await Browser.start(chrome).catch((e) => {
    server.close();
    throw e;
  });
  try {
    const out: Look[] = [];
    for (const r of saves.rooms) out.push(await lookAt(b, origin, saves.slot, r, dir));
    return out;
  } finally {
    await b.close();
    server.close();
  }
}
