import { describe, it, expect, beforeEach } from 'vitest';
import { useUiStore } from './ui';

beforeEach(() => {
  useUiStore.setState({ expandedFolders: { '/vault': ['a', 'a/b', 'ab'] }, selectedFolder: 'a/b' });
});

describe('remapFolders', () => {
  it('follows a moved folder', () => {
    useUiStore.getState().remapFolders('/vault', 'a', 'c/a');

    expect(useUiStore.getState().expandedFolders['/vault']).toEqual(['c/a', 'c/a/b', 'ab']);
    expect(useUiStore.getState().selectedFolder).toBe('c/a/b');
  });

  it('forgets a deleted folder', () => {
    useUiStore.getState().remapFolders('/vault', 'a', null);

    expect(useUiStore.getState().expandedFolders['/vault']).toEqual(['ab']);
    expect(useUiStore.getState().selectedFolder).toBe('');
  });
});
