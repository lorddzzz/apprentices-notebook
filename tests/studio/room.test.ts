import { expect, test } from 'vitest';
import { startBattle } from '../../src/app/flow';
import { parseSaveText, saveText } from '../../src/app/save';
import { DISTRICTS_OPEN, openRoom, ordinaryRooms, roomKey, saveAt } from '../../studio/room';

test('every ordinary room has a save the game accepts, and it opens the same board', () => {
  for (const ref of DISTRICTS_OPEN.flatMap(ordinaryRooms)) {
    const save = saveAt(ref);
    const board = startBattle(parseSaveText(saveText(save))).state;
    const studio = openRoom(ref, save.trip?.seed ?? 0);
    expect(board.units, roomKey(ref)).toEqual(studio.units);
    expect(board.tiles, roomKey(ref)).toEqual(studio.tiles);
  }
});
