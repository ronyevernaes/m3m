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

describe('renaming a linked note', () => {
  const makeNote = (id: string, title: string, body = '') => ({
    path: `/vault/${title.toLowerCase()}-${id}.md`,
    frontmatter: { id, title, created: '', modified: '', tags: [], links: [] },
    body,
  });
  const target = makeNote('target01', 'Old');
  const linker = makeNote('linker01', 'Linker', '[[Old]]');
  const store = () => useVaultStore.getState();

  /** Opens both notes, with the target active and retitled. */
  function retitle() {
    store().openTab(linker);
    store().openTab(target);
    store().updateCurrentNoteTitle('Ne');
    store().updateCurrentNoteTitle('New');
  }

  beforeEach(() => {
    mockInvoke.mockImplementation(async (command, args) => {
      if (command === 'rename_wikilinks') return [linker.path];
      if (command === 'read_note') {
        const { path } = args as { path: string };
        return { path, content: '---\nid: linker01\ntitle: Linker\n---\n[[New]]\n' };
      }
      return command.startsWith('list_') ? [] : undefined;
    });
  });

  it('leaves links alone on autosave', async () => {
    retitle();
    const { result } = renderHook(() => useVault());
    await act(() => result.current.saveCurrentNote(undefined, { commit: false }));

    expect(mockInvoke).not.toHaveBeenCalledWith('rename_wikilinks', expect.anything());
    expect(store().openTabs[1].linkedTitle).toBe('Old');
  });

  it('updates links and open notes when the title is committed after an autosave', async () => {
    retitle();
    const { result } = renderHook(() => useVault());
    await act(() => result.current.saveCurrentNote(undefined, { commit: false }));
    await act(() => result.current.saveAllDirtyTabs());

    expect(mockInvoke).toHaveBeenCalledWith('rename_wikilinks', {
      vaultPath: '/vault',
      notePath: '/vault/new-target01.md',
      oldTitle: 'Old',
      newTitle: 'New',
    });
    expect(store().openTabs[0].note.body.trim()).toBe('[[New]]');
    expect(store().openTabs[1].linkedTitle).toBeUndefined();
  });

  it('reloads the editor when the open note was rewritten', async () => {
    retitle();
    const { result } = renderHook(() => useVault());
    const saving = result.current.saveCurrentNote();
    // The user switches to the linking note while the save is running.
    store().setActiveTab(linker.path);
    await act(() => saving);

    expect(store().activeTabPath).toBe(linker.path);
    expect(store().currentNote?.body.trim()).toBe('[[New]]');
    expect(store().contentRevision).toBeGreaterThan(0);
  });

  it('saves an unsaved linking note before rewriting it, keeping its backlink', async () => {
    store().openTab(linker);
    store().updateCurrentNoteBody('draft [[Old]]');
    store().openTab(target);
    store().updateCurrentNoteTitle('New');

    const { result } = renderHook(() => useVault());
    await act(() => result.current.saveCurrentNote());

    const commands = mockInvoke.mock.calls.map(([command]) => command);
    const draft = mockInvoke.mock.calls.findIndex(
      ([command, args]) => command === 'write_note' && JSON.stringify(args).includes('draft'),
    );
    expect(draft).toBeGreaterThan(-1);
    expect(draft).toBeLessThan(commands.indexOf('rename_wikilinks'));
    expect(JSON.stringify(mockInvoke.mock.calls[draft][1])).toContain('target01');
  });
});
