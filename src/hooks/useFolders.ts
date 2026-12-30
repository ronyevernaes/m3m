import { useCallback } from 'react';
import { createFolder, deleteFolder, moveFolder, moveNote } from '../lib/ipc';
import { baseName, joinPath, parentDir, remapPath } from '../lib/notePath';
import { useVaultStore } from '../store/vault';
import { useUiStore } from '../store/ui';
import { useVault } from './useVault';
import { useFlushTabs } from './useFlushTabs';

const child = (parent: string, name: string) => (parent ? `${parent}/${name}` : name);

export function useFolders() {
  const { loadNotes } = useVault();
  const flushTabs = useFlushTabs();

  /** Runs one folder operation on the open vault, then refreshes the list. */
  const run = useCallback(
    async (operation: (vaultPath: string) => Promise<void>) => {
      const { vaultPath, setError } = useVaultStore.getState();
      if (!vaultPath) return;
      setError(null);
      try {
        await operation(vaultPath);
        await loadNotes();
      } catch (err) {
        setError(String(err));
      }
    },
    [loadNotes],
  );

  const create = useCallback(
    (parent: string, name: string) =>
      run(async (vaultPath) => {
        await createFolder(vaultPath, child(parent, name));
        if (parent) useUiStore.getState().setFolderExpanded(vaultPath, parent, true);
      }),
    [run],
  );

  const relocate = useCallback(
    (from: string, to: string) =>
      run(async (vaultPath) => {
        if (from === to) return;
        await flushTabs();
        await moveFolder(vaultPath, from, to);
        useVaultStore.getState().remapPaths(joinPath(vaultPath, from), joinPath(vaultPath, to));
        useUiStore.getState().remapFolders(vaultPath, from, to);
      }),
    [run, flushTabs],
  );

  const rename = useCallback(
    (folder: string, name: string) => relocate(folder, child(parentDir(folder), name)),
    [relocate],
  );

  const moveInto = useCallback(
    (folder: string, parent: string) => relocate(folder, child(parent, baseName(folder))),
    [relocate],
  );

  const remove = useCallback(
    (folder: string) =>
      run(async (vaultPath) => {
        await deleteFolder(vaultPath, folder);
        const root = joinPath(vaultPath, folder);
        const { openTabs, closeTab } = useVaultStore.getState();
        openTabs
          .map((t) => t.note.path)
          .filter((path) => remapPath(path, root, '') !== path)
          .forEach(closeTab);
        useUiStore.getState().remapFolders(vaultPath, folder, null);
      }),
    [run],
  );

  const moveNoteInto = useCallback(
    (notePath: string, folder: string) =>
      run(async (vaultPath) => {
        const currentPath = await flushTabs();
        const from = currentPath(notePath);
        const to = await moveNote(vaultPath, from, folder);
        useVaultStore.getState().remapPaths(from, to);
      }),
    [run, flushTabs],
  );

  return { create, rename, moveInto, moveNoteInto, remove };
}
