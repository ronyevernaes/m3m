import { describe, it, expect, beforeEach } from 'vitest';
import { useUiStore } from './ui';

beforeEach(() => {
  useUiStore.setState({ expandedFolders: { '/vault': ['a', 'a/b', 'ab'] }, selectedFolder: 'a/b' });
});

describe('setCollapsedSections', () => {
  it('replaces the folded sections of one note', () => {
    useUiStore.setState({ collapsedSections: { a: ['0'], b: ['1'] } });
    useUiStore.getState().setCollapsedSections('a', ['2']);

    expect(useUiStore.getState().collapsedSections).toEqual({ a: ['2'], b: ['1'] });
  });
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
