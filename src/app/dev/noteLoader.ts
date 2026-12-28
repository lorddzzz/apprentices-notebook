import type { Action } from '$engine';
import type { GameStore } from '../game.svelte';
import { checkNote, isNoteId, type Note } from '../playtest/note';
import { go } from '../router.svelte';
import { parseHash } from '../routes';
import { parseSaveText, saveText } from '../save';
import { type FixtureDocument, waitForTestid } from './loader';

/**
 * PL-13: `#/fixture?note=<id>` opens a playtest note where it was written, on the fixture's memory
 * save. Triage puts notes in `playtest-inbox/<id>/` (`scripts/playtest/inbox.ts`), which only the dev
 * server can serve. Progress is on `<html>`, as for any fixture.
 */
export const NOTES_DIR = 'playtest-inbox';

export function noteRequested(hash: string): string | null {
  const id = new URLSearchParams(hash.split('?')[1] ?? '').get('note');
  return isNoteId(id) ? id : null;
}

export interface NoteLoaderDeps {
  game: GameStore;
  doc: FixtureDocument;
  read(id: string): Promise<unknown>;
  timeoutMs?: number;
}

/**
 * The note's save. When the picture shows an action still playing, that action is taken off the save
 * and handed back, to be played again up to the same step.
 */
export function startOf(note: Note): { text: string; replay: Action | null } {
  const save = parseSaveText(note.save);
  const step = note.fight?.playbackStep ?? 0;
  const last = save.trip?.actions.at(-1);
  if (!save.trip || !last || step === 0) return { text: note.save, replay: null };
  const trip = { ...save.trip, actions: save.trip.actions.slice(0, -1) };
  return { text: saveText({ ...save, trip }), replay: last };
}

export async function runNote(id: string, deps: NoteLoaderDeps): Promise<string | null> {
  const root = deps.doc.documentElement;
  root.dataset.fixture = id;
  root.dataset.fixtureState = 'loading';
  delete root.dataset.fixtureError;
  try {
    const checked = checkNote(await deps.read(id));
    if (!checked.ok) throw new Error(checked.problems.join(', '));
    const { note } = checked;
    const { game } = deps;
    const { text, replay } = startOf(note);
    const refused = game.importText(text);
    if (refused !== null) throw new Error(refused);
    const member = game.save.profile.household.members.find((m) => m === note.study?.member);
    if (member) game.selectMember(member);
    const step = note.fight?.playbackStep ?? 0;
    // With nothing played yet the picture shows the fight's opening, which reads `step` itself.
    const params = { ...note.screen.params };
    if (note.fight && !replay && step > 0) params.step = String(step);
    go(parseHash(`#/${note.screen.route}`).route, params, { replace: true });
    if (note.fight) {
      if (!(await waitForTestid(deps.doc, 'board', deps.timeoutMs))) throw new Error('no board');
      if (replay && game.battle) {
        // The fight's opening would otherwise take the freeze meant for this action.
        game.battle.skip();
        game.battle.playback.freezeAt(step);
        void game.battle.dispatch(replay);
      }
    }
  } catch (e) {
    const why = e instanceof Error ? e.message : String(e);
    root.dataset.fixtureState = 'failed';
    root.dataset.fixtureError = why;
    console.error(`note ${id}: ${why}`);
    return why;
  }
  root.dataset.fixtureState = 'ready';
  return null;
}

export async function fetchNote(id: string): Promise<unknown> {
  const res = await fetch(`${import.meta.env.BASE_URL}${NOTES_DIR}/${id}/note.json`);
  if (!res.ok) throw new Error(`no note at ${NOTES_DIR}/${id}`);
  return res.json();
}
