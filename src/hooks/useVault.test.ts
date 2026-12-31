import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useVault } from './useVault';
import { useVaultStore } from '../store/vault';
import { useUiStore } from '../store/ui';

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

import { invoke } from '@tauri-apps/api/core';
const mockInvoke = vi.mocked(invoke);

const NOTE_CONTENT = `---
id: 01ARZ3NDEKTSV4RRFFQ69G5FAV
title: Test Note
created: '2026-01-01T00:00:00.000Z'
modified: '2026-01-01T00:00:00.000Z'
tags: []
links: []
---

Hello world
`;

beforeEach(() => {
  vi.clearAllMocks();
  useVaultStore.setState({
    vaultPath: '/vault',
    notes: [],
    currentNote: null,
    isDirty: false,
    isLoading: false,
    error: null,
    openTabs: [],
    activeTabPath: null,
  });
});

describe('useVault', () => {
  it('openNote calls invoke read_note and sets currentNote', async () => {
    mockInvoke.mockResolvedValueOnce({ path: '/vault/test.md', content: NOTE_CONTENT });

    const { result } = renderHook(() => useVault());
    await act(async () => {
      await result.current.openNote('/vault/test.md');
    });

    expect(mockInvoke).toHaveBeenCalledWith('read_note', { path: '/vault/test.md' });
    expect(result.current.currentNote?.frontmatter.title).toBe('Test Note');
  });

  it('loadNotes calls invoke list_notes', async () => {
    mockInvoke.mockResolvedValueOnce([]);

    const { result } = renderHook(() => useVault());
    await act(async () => {
      await result.current.loadNotes();
    });

    expect(mockInvoke).toHaveBeenCalledWith('list_notes', { vaultPath: '/vault' });
  });

  it('deleteNote calls invoke delete_note and removes note from store', async () => {
    useVaultStore.setState({
      notes: [
        { id: 'abc', title: 'Note A', path: '/vault/note-a.md', folder: '', modified: '', tags: [] },
        { id: 'def', title: 'Note B', path: '/vault/note-b.md', folder: '', modified: '', tags: [] },
      ],
      currentNote: null,
    });
    mockInvoke.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useVault());
    await act(async () => {
      await result.current.deleteNote('/vault/note-a.md');
    });

    expect(mockInvoke).toHaveBeenCalledWith('delete_note', { path: '/vault/note-a.md' });
    expect(useVaultStore.getState().notes).toHaveLength(1);
    expect(useVaultStore.getState().notes[0].path).toBe('/vault/note-b.md');
  });

  it('deleteNote clears currentNote when the deleted note is open', async () => {
    const noteA = {
      path: '/vault/note-a.md',
      frontmatter: { id: 'abc', title: 'Note A', created: '', modified: '', tags: [], links: [] },
      body: '',
    };
    useVaultStore.setState({
      notes: [{ id: 'abc', title: 'Note A', path: '/vault/note-a.md', folder: '', modified: '', tags: [] }],
      currentNote: noteA,
      activeTabPath: noteA.path,
      openTabs: [{ note: noteA, isDirty: false }],
    });
    mockInvoke.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useVault());
    await act(async () => {
      await result.current.deleteNote('/vault/note-a.md');
    });

    expect(useVaultStore.getState().currentNote).toBeNull();
  });

  it('saveCurrentNote calls invoke write_note with serialized content', async () => {
    useVaultStore.setState({
      currentNote: {
        path: '/vault/test.md',
        frontmatter: {
          id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
          title: 'Test',
          created: '2026-01-01T00:00:00.000Z',
          modified: '2026-01-01T00:00:00.000Z',
          tags: [],
          links: [],
        },
        body: 'Hello',
      },
      isDirty: true,
      vaultPath: '/vault',
    });

    mockInvoke
      .mockResolvedValueOnce(undefined)          // rename_note (title slug differs from current filename)
      .mockResolvedValueOnce('/vault/test-q69g5fav.md') // write_note
      .mockResolvedValueOnce([]);                // list_notes

    const { result } = renderHook(() => useVault());
    await act(async () => {
      await result.current.saveCurrentNote();
    });

    expect(mockInvoke).toHaveBeenCalledWith('write_note', expect.objectContaining({ content: expect.stringContaining('title: Test') }));
    expect(result.current.isDirty).toBe(false);
  });

  it('creates new notes in the selected folder, unless it is gone', async () => {
    mockInvoke.mockResolvedValue([]);
    useVaultStore.setState({ folders: ['work'] });
    const { result } = renderHook(() => useVault());

    for (const [selected, expected] of [['work', /^\/vault\/work\/untitled-/], ['gone', /^\/vault\/untitled-/]] as const) {
      useUiStore.setState({ selectedFolder: selected });
      await act(async () => {
        await result.current.newNote();
      });
      expect(useVaultStore.getState().currentNote?.path).toMatch(expected);
    }
  });

  it('saving a note in a folder keeps it in that folder', async () => {
    const note = {
      path: '/vault/work/old-name.md',
      frontmatter: { id: '01ARZ3NDEKTSV4RRFFQ69G5FAV', title: 'Plan', created: '', modified: '', tags: [], links: [] },
      body: '',
    };
    useVaultStore.setState({ currentNote: note, isDirty: true });
    mockInvoke.mockResolvedValue([]);

    const { result } = renderHook(() => useVault());
    await act(async () => {
      await result.current.saveCurrentNote();
    });

    expect(mockInvoke).toHaveBeenCalledWith('rename_note', {
      oldPath: '/vault/work/old-name.md',
      newPath: '/vault/work/plan-q69g5fav.md',
    });
  });
});
