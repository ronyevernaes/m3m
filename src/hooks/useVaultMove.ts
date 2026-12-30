import { useCallback } from 'react';
import { checkVaultMove, getBacklinks, moveToVault, readNote } from '../lib/ipc';
import { parseNote } from '../lib/frontmatter';
import { countBrokenLinks, type BrokenLinks } from '../lib/moveLinks';
import { joinPath } from '../lib/notePath';
import { useVaultStore } from '../store/vault';
import { useUiStore } from '../store/ui';
import type { MoveItem, MovePlan } from '../types/note';
import { useVault } from './useVault';
import { useFlushTabs } from './useFlushTabs';

export interface VaultMove {
  item: MoveItem;
  vaultId: string;
  folder: string;
}

export interface VaultMovePreview extends VaultMove {
  plan: MovePlan;
  links: BrokenLinks;
}

export function useVaultMove() {
  const { loadNotes } = useVault();
  const flushTabs = useFlushTabs();

  /** Saves open notes, then reports what the move would do. */
  const preview = useCallback(
    async ({ item, vaultId, folder }: VaultMove): Promise<VaultMovePreview> => {
      const { vaultPath } = useVaultStore.getState();
      if (!vaultPath) throw new Error('No vault is open.');

      const currentPath = await flushTabs();
      const current = item.kind === 'note' ? { ...item, path: currentPath(item.path) } : item;
      const plan = await checkVaultMove(vaultPath, current, vaultId, folder);

      await loadNotes();
      const moved = await Promise.all(
        plan.notes.map(async ({ path, id }) => ({
          path,
          id,
          body: parseNote((await readNote(path)).content, path).body,
          backlinks: id ? await getBacklinks(id) : [],
        })),
      );
      const links = countBrokenLinks(moved, useVaultStore.getState().notes);

      return { item: current, vaultId, folder, plan, links };
    },
    [flushTabs, loadNotes],
  );

  const move = useCallback(
    async ({ item, vaultId, folder }: VaultMove) => {
      const { vaultPath } = useVaultStore.getState();
      if (!vaultPath) return;

      await flushTabs();
      try {
        await moveToVault(vaultPath, item, vaultId, folder);
        const root = item.kind === 'note' ? item.path : joinPath(vaultPath, item.path);
        useVaultStore.getState().closeTabsUnder(root);
        if (item.kind === 'folder') useUiStore.getState().remapFolders(vaultPath, item.path, null);
      } finally {
        await loadNotes();
      }
    },
    [flushTabs, loadNotes],
  );

  return { preview, move };
}
