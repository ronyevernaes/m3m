import { describe, it, expect } from 'vitest';
import { canDrop, folderDrag, noteDrag } from './dragItem';

describe('canDrop', () => {
  it('accepts a note anywhere but where it is', () => {
    expect(canDrop(noteDrag('/v/a/n.md', 'a'), 'a')).toBe(false);
    expect(canDrop(noteDrag('/v/a/n.md', 'a'), '')).toBe(true);
  });

  it('rejects moving a folder into itself or its parent', () => {
    const folder = folderDrag('a/b');
    expect(canDrop(folder, 'a')).toBe(false);
    expect(canDrop(folder, 'a/b')).toBe(false);
    expect(canDrop(folder, 'a/b/c')).toBe(false);
    expect(canDrop(folder, 'a/bc')).toBe(true);
    expect(canDrop(folder, '')).toBe(true);
  });
});
