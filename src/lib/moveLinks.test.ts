import { describe, it, expect } from 'vitest';
import { countBrokenLinks } from './moveLinks';
import type { NoteListItem } from '../types/note';

const note = (id: string): NoteListItem => ({
  id,
  title: id,
  path: `/vault/${id}.md`,
  folder: '',
  modified: '',
  tags: [],
});
const backlink = (id: string) => ({ id, title: id, path: `/vault/${id}.md`, modified: '' });
const notes = ['a', 'b', 'c'].map(note);

describe('countBrokenLinks', () => {
  it('ignores links between notes that move together', () => {
    const moved = [
      { path: '/vault/a.md', id: 'a', body: '[[b]] [[c]] [[missing]]', backlinks: [backlink('b')] },
      { path: '/vault/b.md', id: 'b', body: '[[a]]', backlinks: [backlink('a'), backlink('c')] },
    ];

    expect(countBrokenLinks(moved, notes)).toEqual({ incoming: 1, outgoing: 1 });
  });

  it('counts a repeated link once', () => {
    const moved = [{ path: '/vault/a.md', id: 'a', body: '[[c]] [[C]]', backlinks: [] }];

    expect(countBrokenLinks(moved, notes)).toEqual({ incoming: 0, outgoing: 1 });
  });
});
