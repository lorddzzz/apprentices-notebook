import { expect, test } from 'vitest';
import { saveNote } from '../../../src/app/playtest/queue';
import { bytes, memoryStore, stored } from './noteFixtures';

test('a saved note comes back whole, oldest first', async () => {
  const store = memoryStore();
  const late = stored({ id: '2026-12-29T15-00-00Z-aaaa' });
  const early = stored();
  await saveNote(store, late);
  await saveNote(store, early);
  expect(await store.all()).toEqual([early, late]);
});

test('an unfinished note is still a draft after a restart', async () => {
  const store = memoryStore();
  await saveNote(store, stored({ status: 'draft', text: 'half a th' }));
  const [back] = await store.all();
  expect(back).toMatchObject({ status: 'draft', text: 'half a th', picture: bytes(1, 2, 3) });
});

test('what is handed out can be changed without changing what is kept', async () => {
  const store = memoryStore();
  await saveNote(store, stored());
  const [first] = await store.all();
  first?.arrived.push('shot.jpg');
  expect((await store.all())[0]?.arrived).toEqual([]);
});

test('removing one note leaves the rest', async () => {
  const store = memoryStore();
  await saveNote(store, stored());
  await saveNote(store, stored({ id: '2026-12-29T15-00-00Z-aaaa' }));
  await store.remove(stored().id);
  expect((await store.all()).map((n) => n.id)).toEqual(['2026-12-29T15-00-00Z-aaaa']);
});

test('a full phone keeps the words and gives up the picture', async () => {
  const store = memoryStore(4);
  expect(await saveNote(store, stored())).toBe('without-picture');
  expect((await store.all())[0]).toMatchObject({
    text: 'This number is hard to read',
    picture: null,
    marked: null,
    shot: null,
    pictureLost: true,
  });
});

test('any other failure is reported, not hidden', async () => {
  const store = memoryStore();
  store.put = () => Promise.reject(new Error('no storage'));
  await expect(saveNote(store, stored())).rejects.toThrow('no storage');
});
