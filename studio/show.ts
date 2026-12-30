import { existsSync, readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { BASE, type Saves, serve } from './look.ts';

/** Escapes a value for a script tag. */
const inScript = (v: string): string => JSON.stringify(v).replaceAll('<', '\\u003c');

/**
 * The morning view: the report, the night's build, and a link from each touched room straight into
 * it. It is its own address, so the save of the installed game is never touched.
 */
export async function show(dir: string, round: number | null, port: number): Promise<void> {
  const out = join(dir, 'out');
  const app = join(out, 'app-work');
  const file = join(out, `saves-${round}.json`);
  const saves: Saves = existsSync(file)
    ? JSON.parse(readFileSync(file, 'utf8'))
    : { slot: '', rooms: [] };
  const page = (path: string): string | null => {
    if (path === '/') return readFileSync(join(dir, 'report.html'), 'utf8');
    if (!path.startsWith('/play/')) return null;
    const room = saves.rooms.find((r) => r.room === path.slice('/play/'.length));
    if (!room) return null;
    return `<!doctype html><script>localStorage.setItem(${inScript(saves.slot)}, ${inScript(room.text)});location.replace(${inScript(`${BASE}#/trip`)})</script>`;
  };
  await serve(app, port, '0.0.0.0', page);
  const at = Object.values(networkInterfaces())
    .flat()
    .filter((x) => x && x.family === 'IPv4' && !x.internal)
    .map((x) => `http://${x?.address}:${port}/`);
  console.log(`Open on any device at home:\n${at.join('\n')}\nStop with Ctrl+C.`);
}
