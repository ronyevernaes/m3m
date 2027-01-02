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

describe('side panels', () => {
  const state = () => useUiStore.getState();

  beforeEach(() => {
    useUiStore.setState({ pinnedPanels: { left: true, right: true }, openPanel: null });
  });

  it('unpins a pinned panel on toggle, then opens and closes it', () => {
    state().togglePanel('left');
    expect(state().pinnedPanels).toEqual({ left: false, right: true });
    expect(state().openPanel).toBeNull();

    state().togglePanel('left');
    expect(state().openPanel).toEqual({ side: 'left', held: true });

    state().togglePanel('left');
    expect(state().openPanel).toBeNull();
  });

  it('never floats a pinned panel', () => {
    state().revealPanel('left');
    state().peekPanel('right');

    expect(state().openPanel).toBeNull();
  });

  it('ends a peek but not a held panel', () => {
    useUiStore.setState({ pinnedPanels: { left: false, right: false } });

    state().peekPanel('left');
    state().endPeek('left');
    expect(state().openPanel).toBeNull();

    state().revealPanel('left');
    state().peekPanel('right');
    state().endPeek('left');
    expect(state().openPanel).toEqual({ side: 'left', held: true });
  });

  it('forgets the floating state when a panel is pinned', () => {
    useUiStore.setState({ pinnedPanels: { left: false, right: true } });
    state().revealPanel('left');

    state().setPanelPinned('left', true);

    expect(state().openPanel).toBeNull();
  });
});
