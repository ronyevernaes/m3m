import { describe, it, expect } from 'vitest';
import { buildTree } from './folderTree';
import type { NoteListItem } from '../types/note';

const note = (folder: string, tags: string[] = []): NoteListItem => ({
  id: folder,
  title: folder,
  path: `/vault/${folder}/n.md`,
  folder,
  modified: '',
  tags,
});

describe('buildTree', () => {
  it('nests folders by name, keeping empty ones', () => {
    const root = buildTree(['b', 'a', 'a/empty'], [note(''), note('a')], null);

    expect(root.notes).toHaveLength(1);
    expect(root.folders.map((f) => f.path)).toEqual(['a', 'b']);
    expect(root.folders[0].folders[0].name).toBe('empty');
    expect(root.folders[0].notes).toHaveLength(1);
  });

  it('keeps only folders with matching notes when a tag is selected', () => {
    const root = buildTree(
      ['a', 'a/deep', 'b'],
      [note('a/deep', ['x']), note('b', ['y']), note('', ['y'])],
      'x',
    );

    expect(root.notes).toHaveLength(0);
    expect(root.folders.map((f) => f.path)).toEqual(['a']);
    expect(root.folders[0].folders[0].notes).toHaveLength(1);
  });

  it('creates folders known only from a note', () => {
    expect(buildTree([], [note('x/y')], null).folders[0].folders[0].path).toBe('x/y');
  });
});
