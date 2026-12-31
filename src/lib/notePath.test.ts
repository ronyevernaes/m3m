import { describe, it, expect } from 'vitest';
import { baseName, joinPath, noteFileName, parentDir, relativeFolder, remapPath, slugify } from './notePath';

describe('notePath', () => {
  it('builds file names from title and id', () => {
    expect(slugify('  Hello, World! ')).toBe('hello-world');
    expect(slugify('***')).toBe('untitled');
    expect(noteFileName('My Note', '01ARZ3NDEKTSV4RRFFQ69G5FAV')).toBe('my-note-q69g5fav.md');
  });

  it('splits and joins paths with either separator', () => {
    expect(parentDir('/vault/a/n.md')).toBe('/vault/a');
    expect(parentDir('C:\\vault\\a\\n.md')).toBe('C:\\vault\\a');
    expect(parentDir('top-level')).toBe('');
    expect(baseName('a/b')).toBe('b');
    expect(joinPath('/vault/', 'a/b')).toBe('/vault/a/b');
    expect(joinPath('/vault', '')).toBe('/vault');
    expect(joinPath('C:\\vault', 'a/b')).toBe('C:\\vault\\a\\b');
  });

  it('returns the vault-relative folder', () => {
    expect(relativeFolder('/vault', '/vault/n.md')).toBe('');
    expect(relativeFolder('/vault/', '/vault/a/b/n.md')).toBe('a/b');
    expect(relativeFolder('C:\\vault', 'C:\\vault\\a\\b\\n.md')).toBe('a/b');
  });

  it('remaps only the path itself and its descendants', () => {
    expect(remapPath('/v/a', '/v/a', '/v/b')).toBe('/v/b');
    expect(remapPath('/v/a/n.md', '/v/a', '/v/b')).toBe('/v/b/n.md');
    expect(remapPath('/v/ab/n.md', '/v/a', '/v/b')).toBe('/v/ab/n.md');
  });
});
