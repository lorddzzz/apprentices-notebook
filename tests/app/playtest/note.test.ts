import { describe, expect, test } from 'vitest';
import {
  buildNote,
  checkNote,
  ERRORS_KEPT,
  EVENTS_KEPT,
  isNoteId,
  noteId,
  noteText,
  scrub,
} from '../../../src/app/playtest/note';
import { context, FAKE_KEY, input } from './noteFixtures';

const reread = (note: unknown): unknown => JSON.parse(JSON.stringify(note));

describe('note ids', () => {
  test('hold the time to the second and sort by it', () => {
    const id = noteId(new Date('2026-12-29T14:03:22.480Z'), () => 0);
    expect(id).toBe('2026-12-29T14-03-22Z-aaaa');
    expect(isNoteId(id)).toBe(true);
    expect(id < noteId(new Date('2026-12-29T14:03:23Z'), () => 0)).toBe(true);
  });

  test('never name another folder', () => {
    expect(isNoteId('../2026-12-29T14-03-22Z-aaaa')).toBe(false);
    expect(isNoteId('2026-12-29T14-03-22Z-aaaa/..')).toBe(false);
  });
});

describe('buildNote', () => {
  test('a full note passes the checker after a trip through its file', () => {
    const note = buildNote(input);
    expect(checkNote(JSON.parse(noteText(note)))).toEqual({ ok: true, note });
    expect(note.format).toBe(1);
    expect(note.build).toBe('8021e3d');
  });

  test('a note without a picture passes too', () => {
    const note = buildNote({ ...input, shot: null, marks: [] });
    expect(checkNote(reread(note)).ok).toBe(true);
    expect(note.shot).toBeNull();
  });

  test('a pin on a picture that does not match the page names nothing', () => {
    const shot = { source: 'attached', width: 900, height: 900, mapping: 'none' } as const;
    const [pin] = buildNote({ ...input, shot }).marks;
    expect(pin).toMatchObject({ kind: 'pin', x: 0.42, under: [] });
  });

  test('keeps the last events and errors, and positions inside the picture', () => {
    const note = buildNote({
      ...input,
      marks: [{ kind: 'stroke', points: [[-0.2, 1.4]] }],
      context: {
        ...context,
        events: Array.from({ length: 50 }, (_, i) => `event ${i}`),
        errors: Array.from({ length: 50 }, (_, i) => ({ at: 'now', message: `error ${i}` })),
      },
    });
    expect(note.events).toHaveLength(EVENTS_KEPT);
    expect(note.events.at(-1)).toBe('event 49');
    expect(note.errors).toHaveLength(ERRORS_KEPT);
    expect(note.marks).toEqual([{ kind: 'stroke', points: [[0, 1]] }]);
  });
});

describe('the key never gets out', () => {
  test('not from the words, an error or the save', () => {
    const note = buildNote({
      ...input,
      text: `my key is ${FAKE_KEY}!`,
      context: {
        ...context,
        errors: [{ at: 'now', message: `Bearer ${FAKE_KEY}` }],
        save: JSON.stringify({ name: FAKE_KEY }),
      },
    });
    expect(noteText(note)).not.toContain(FAKE_KEY);
    expect(note.text).toBe('my key is [key]!');
    expect(checkNote(reread(note)).ok).toBe(true);
  });

  test('older kinds of key are caught too', () => {
    expect(scrub(`a ghp_${'1'.repeat(36)} b`)).toBe('a [key] b');
  });

  test('a note that holds one is rejected', () => {
    const note = { ...buildNote(input), text: FAKE_KEY };
    expect(checkNote(note)).toEqual({ ok: false, problems: ['holds a key'] });
  });
});

describe('checkNote', () => {
  test('rejects what is not a note, naming the fields and never their content', () => {
    expect(checkNote(null).ok).toBe(false);
    expect(checkNote([]).ok).toBe(false);
    const bad = { ...buildNote(input), id: '../../etc', format: 2, marks: [{ kind: 'pin', x: 3 }] };
    expect(checkNote(bad)).toEqual({
      ok: false,
      problems: [
        'format is missing or wrong',
        'id is missing or wrong',
        'marks is missing or wrong',
      ],
    });
  });

  test('rejects fields it does not know', () => {
    const extra = { ...buildNote(input), 'do this now': 1 };
    expect(checkNote(extra)).toEqual({ ok: false, problems: ['an unknown field'] });
  });

  test('rejects a note that says nothing', () => {
    expect(checkNote(buildNote({ ...input, text: '  ', marks: [] })).ok).toBe(false);
  });
});
