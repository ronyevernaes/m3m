import { useCallback } from 'react';
import { useVaultStore } from '../store/vault';
import { useVault } from './useVault';

/**
 * Saves unsaved tabs before files move or the vault changes. Saving can rename a note after its new
 * title, so the result maps an old tab path to its current one.
 */
export function useFlushTabs() {
  const { saveAllDirtyTabs } = useVault();

  return useCallback(async () => {
    const before = useVaultStore.getState().openTabs.map((t) => t.note.path);
    await saveAllDirtyTabs();
    const { openTabs } = useVaultStore.getState();
    if (openTabs.some((t) => t.isDirty)) {
      throw new Error('Could not save open notes, so nothing was changed.');
    }
    return (path: string) => openTabs[before.indexOf(path)]?.note.path ?? path;
  }, [saveAllDirtyTabs]);
}
