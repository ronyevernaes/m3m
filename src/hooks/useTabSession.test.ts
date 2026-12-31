import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useTabSession } from './useTabSession';
import { useVaultStore } from '../store/vault';
import { useUiStore } from '../store/ui';
import { parseNote } from '../lib/frontmatter';

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

import { invoke } from '@tauri-apps/api/core';
const mockInvoke = vi.mocked(invoke);

const note = (path: string) => parseNote('', path);
const paths = () => useVaultStore.getState().openTabs.map((t) => t.note.path);
const sessions = () => useUiStore.getState().tabSessions;

beforeEach(() => {
  vi.clearAllMocks();
  useUiStore.setState({ tabSessions: {} });
  useVaultStore.setState({ vaultPath: null, openTabs: [], activeTabPath: null, currentNote: null });
  mockInvoke.mockImplementation(async (_command, args) => {
    const { path } = args as { path: string };
    if (path.endsWith('gone.md')) throw new Error('not found');
    return { path, content: '' };
  });
});

describe('useTabSession', () => {
  it('records the tabs and the active tab of the open vault', () => {
    renderHook(() => useTabSession());

    act(() => {
      useVaultStore.getState().setVaultPath('/work');
      useVaultStore.getState().openTab(note('/work/a.md'));
      useVaultStore.getState().openTab(note('/work/b.md'));
      useVaultStore.getState().setActiveTab('/work/a.md');
    });

    expect(sessions()['/work']).toEqual({ paths: ['/work/a.md', '/work/b.md'], active: '/work/a.md' });
  });

  it('records that every tab was closed by the user', () => {
    renderHook(() => useTabSession());

    act(() => {
      useVaultStore.getState().setVaultPath('/work');
      useVaultStore.getState().openTab(note('/work/a.md'));
      useVaultStore.getState().closeTab('/work/a.md');
    });

    expect(sessions()['/work']).toEqual({ paths: [], active: null });
  });

  it('keeps the session of a vault that is left', () => {
    renderHook(() => useTabSession());

    act(() => {
      useVaultStore.getState().setVaultPath('/work');
      useVaultStore.getState().openTab(note('/work/a.md'));
      useVaultStore.getState().closeAllTabs();
      useVaultStore.getState().setVaultPath('/personal');
    });

    expect(sessions()['/work']).toEqual({ paths: ['/work/a.md'], active: '/work/a.md' });
    expect(sessions()['/personal']).toBeUndefined();
  });

  it('reopens the recorded tabs, skipping missing notes', async () => {
    useUiStore.setState({
      tabSessions: {
        '/work': { paths: ['/work/a.md', '/work/gone.md', '/work/b.md'], active: '/work/b.md' },
      },
    });
    renderHook(() => useTabSession());

    act(() => useVaultStore.getState().setVaultPath('/work'));

    await waitFor(() => expect(paths()).toEqual(['/work/a.md', '/work/b.md']));
    expect(useVaultStore.getState().activeTabPath).toBe('/work/b.md');
    expect(useVaultStore.getState().currentNote?.path).toBe('/work/b.md');
  });

  it('does not reopen tabs into a vault opened in the meantime', async () => {
    useUiStore.setState({ tabSessions: { '/work': { paths: ['/work/a.md'], active: '/work/a.md' } } });
    renderHook(() => useTabSession());

    await act(async () => {
      useVaultStore.getState().setVaultPath('/work');
      useVaultStore.getState().setVaultPath('/personal');
    });

    expect(paths()).toEqual([]);
  });
});
