import { describe, expect, it } from 'vitest';
import { apply, decide, hasContent, mergeNotes, pick } from './cloudRules';
import { freshState, seedState } from './seed';

describe('saving online', () => {
  it('never uploads an untouched phone', () => {
    expect(hasContent(freshState(), 'shared')).toBe(false);
    expect(hasContent(freshState(), 'private')).toBe(false);
    expect(decide({ meta: undefined, remote: null, content: false, canWrite: true })).toBe('none');
  });

  it('uploads what is already on his phone the first time', () => {
    expect(hasContent(seedState(), 'shared')).toBe(true);
    expect(decide({ meta: undefined, remote: null, content: true, canWrite: true })).toBe('insert');
  });

  it('gives a new phone the saved copy instead of overwriting it', () => {
    expect(decide({ meta: undefined, remote: 'v1', content: true, canWrite: true })).toBe('pull');
  });

  it('saves changes only on top of the version it has seen', () => {
    expect(decide({ meta: { version: 'v1', dirty: true }, remote: 'v1', content: true, canWrite: true })).toBe('update');
    expect(decide({ meta: { version: 'v1', dirty: true }, remote: 'v2', content: true, canWrite: true })).toBe('pull');
  });

  it('never writes from the partner account', () => {
    expect(decide({ meta: undefined, remote: null, content: true, canWrite: false })).toBe('none');
    expect(decide({ meta: { version: 'v1', dirty: true }, remote: 'v1', content: true, canWrite: false })).toBe('none');
  });

  it('keeps notes and the PIN out, and removes what was removed elsewhere', () => {
    const mine = { ...seedState(), spacePin: '0000', gymPlan: { 1: 'Legs' } };
    expect(Object.keys(pick(mine, 'shared'))).not.toContain('notes');
    expect(Object.keys({ ...pick(mine, 'shared'), ...pick(mine, 'private') })).not.toContain('spacePin');
    const next = apply(mine, 'shared', pick(freshState(), 'shared'));
    expect(next.subjects).toEqual([]);
    expect(next.gymPlan).toBeUndefined();
    expect(next.notes).toBe(mine.notes);
  });
});

describe('notes online', () => {
  const note = (id: string, extra = {}) => ({ id, text: id, delivery: 'now' as const, deliveredAt: null, ...extra });
  const none = { edited: [], deleted: [] };

  it('keeps unsaved notes, and drops saved ones deleted elsewhere', () => {
    const local = [note('new'), note('gone', { remote: true })];
    expect(mergeNotes(local, [note('a', { remote: true })], none).map((n) => n.id)).toEqual(['new', 'a']);
  });

  it('keeps a delivery and an edit that are not saved yet', () => {
    const local = [note('a', { remote: true, deliveredAt: 5, text: 'edited' })];
    const [merged] = mergeNotes(local, [note('a', { remote: true })], { edited: ['a'], deleted: [] });
    expect(merged).toMatchObject({ deliveredAt: 5, text: 'edited' });
  });

  it('does not bring back a note she just deleted', () => {
    expect(mergeNotes([], [note('a', { remote: true })], { edited: [], deleted: ['a'] })).toEqual([]);
  });
});
