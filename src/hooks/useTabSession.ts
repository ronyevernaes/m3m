import { useEffect } from 'react';
import { readNote } from '../lib/ipc';
import { parseNote } from '../lib/frontmatter';
import { useVaultStore, type OpenTab } from '../store/vault';
import { useUiStore } from '../store/ui';

const tabPaths = (tabs: OpenTab[]) => tabs.map((t) => t.note.path);

async function loadNote(path: string) {
  const raw = await readNote(path);
  return parseNote(raw.content, raw.path);
}

/** Remembers the open tabs of each vault and reopens them when it is opened again. */
export function useTabSession() {
  const vaultPath = useVaultStore((s) => s.vaultPath);

  // Recorded as tabs change, so that nothing depends on a clean shutdown.
  useEffect(
    () =>
      useVaultStore.subscribe((state, prev) => {
        if (!state.vaultPath) return;
        const paths = tabPaths(state.openTabs);
        const before = tabPaths(prev.openTabs);
        const unchanged =
          state.activeTabPath === prev.activeTabPath &&
          paths.length === before.length &&
          paths.every((path, i) => path === before[i]);
        if (unchanged) return;
        useUiStore.getState().setTabSession(state.vaultPath, { paths, active: state.activeTabPath });
      }),
    [],
  );

  useEffect(() => {
    if (!vaultPath) return;
    const session = useUiStore.getState().tabSessions[vaultPath];
    if (!session?.paths.length) return;
    let cancelled = false;
    const restore = async () => {
      // Notes that were moved or deleted outside the app are skipped.
      const results = await Promise.allSettled(session.paths.map(loadNote));
      if (cancelled || useVaultStore.getState().vaultPath !== vaultPath) return;
      const notes = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      useVaultStore.getState().restoreTabs(notes, session.active);
    };
    restore();
    return () => {
      cancelled = true;
    };
  }, [vaultPath]);
}
