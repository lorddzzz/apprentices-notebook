import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { newSave, startTrip } from '$engine';
import { startOf } from '../../../src/app/dev/noteLoader';
import { GameStore } from '../../../src/app/game.svelte';
import { LabStore } from '../../../src/app/lab.svelte';
import { freezeGame, readGame, safariVersion } from '../../../src/app/playtest/context';
import { buildNote, checkNote } from '../../../src/app/playtest/note';
import { memoryBackend, saveText } from '../../../src/app/save';
import { context, input } from './noteFixtures';

const none = new URLSearchParams();

function fighting(): { game: GameStore; lab: LabStore } {
  const save = newSave(1);
  const game = new GameStore(
    memoryBackend(saveText({ ...save, trip: startTrip(save.profile, 41) })),
    () => 1,
  );
  game.ensureBattle();
  return { game, lab: new LabStore(game) };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('in a fight', () => {
  test('the note names the fight and holds a save that leads back to it', () => {
    const { game, lab } = fighting();
    game.battle?.skip();
    void game.battle?.dispatch({ type: 'endTurn' });
    const read = readGame({ game, lab, route: 'trip', params: none });
    expect(read.resolved).toBe('battle');
    expect(read.fight).toMatchObject({ seed: 41, encounter: 0, actionCount: 1 });
    expect(read.events.length).toBeGreaterThan(0);

    const again = new GameStore(memoryBackend(read.save), () => 1);
    again.ensureBattle();
    expect(again.battle?.state).toEqual(game.battle?.state);
    game.battle?.dispose();
    again.battle?.dispose();
  });

  test('freezing holds the step on screen; letting go plays on from it', () => {
    const { game, lab } = fighting();
    const battle = game.battle;
    battle?.skip();
    void battle?.dispatch({ type: 'endTurn' });
    expect(battle?.busy).toBe(true);
    const animation = { playState: 'running', pause: vi.fn(), play: vi.fn() };
    animation.pause.mockImplementation(() => {
      animation.playState = 'paused';
    });
    const doc = { getAnimations: () => [animation] } as unknown as Document;
    const index = battle?.playback.index;
    const letGo = freezeGame(game, lab, doc);
    vi.advanceTimersByTime(60_000);
    expect(battle?.playback.index).toBe(index);
    letGo();
    expect(animation.play).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(60_000);
    expect(battle?.busy).toBe(false);
  });

  test('a note caught mid-action is opened one action earlier, with that action to replay', () => {
    const { game, lab } = fighting();
    game.battle?.skip();
    void game.battle?.dispatch({ type: 'endTurn' });
    const { fight, save } = readGame({ game, lab, route: 'trip', params: none });
    const note = buildNote({ ...input, context: { ...context, fight, save } });
    expect(checkNote(JSON.parse(JSON.stringify(note))).ok).toBe(true);
    const at = (playbackStep: number | null) =>
      startOf({ ...note, fight: fight && { ...fight, playbackStep } });
    expect(at(null)).toEqual({ text: note.save, replay: null });
    expect(at(2).replay).toEqual({ type: 'endTurn' });
    const again = new GameStore(memoryBackend(at(2).text), () => 1);
    expect(again.save.trip?.actions).toEqual([]);
    game.battle?.dispose();
  });
});

test('the Study gives the open page and the tool', () => {
  const game = new GameStore(memoryBackend(saveText(newSave(1))), () => 1);
  const read = readGame({ game, lab: new LabStore(game), route: 'study', params: none });
  expect(read.study).toMatchObject({ member: game.member, tool: 'none', unsavedLattice: null });
  expect(read.fight).toBeNull();
});

test('the Lab gives its scenario and what the scenario leaves out', () => {
  const game = new GameStore(memoryBackend(saveText(newSave(1))), () => 1);
  const lab = new LabStore(game);
  lab.load('sandbox');
  const read = readGame({ game, lab, route: 'lab', params: none });
  expect(read.lab).toMatchObject({ mode: 'play', notCarried: [] });
  expect(read.lab?.scenario).toMatchObject({ id: expect.stringMatching(/^lab-/) });
  lab.session?.dispose();
});

test('the Safari version comes from the phone’s own words', () => {
  const iphone =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1';
  expect(safariVersion(iphone)).toBe('27.2');
  expect(safariVersion('Chrome/150')).toBeNull();
});
