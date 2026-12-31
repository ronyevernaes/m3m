import { useCallback } from 'react';
import {
  listVaults,
  createVault,
  registerVault,
  renameVault,
  removeVault,
  revealVault,
  pickFolder,
  openVault,
  updateVaultColor,
} from '../lib/ipc';
import { useVaultStore } from '../store/vault';
import { useVaultSettingsStore } from '../store/vaultSettings';
import { useFlushTabs } from './useFlushTabs';
import type { VaultEntry } from '../types/vault';

const PRESET_COLORS = ['#a855f7', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

export function useVaultRegistry() {
  const store = useVaultStore();
  const flushTabs = useFlushTabs();

  /** Tabs belong to one vault: save them while it is still loaded, then close them. */
  const leaveVault = useCallback(async () => {
    await flushTabs();
    useVaultStore.getState().closeAllTabs();
  }, [flushTabs]);

  const loadVaults = useCallback(async (restoreLastVault = true) => {
    store.setRegistryLoading(true);
    try {
      const { vaults, lastActiveVault } = await listVaults();
      store.setVaults(vaults);
      if (restoreLastVault && lastActiveVault) {
        const entry = vaults.find((v) => v.id === lastActiveVault);
        if (entry) {
          try {
            await openVault(entry.path);
            store.setVaultPath(entry.path);
            store.setActiveVaultId(entry.id);
            await useVaultSettingsStore.getState().loadVaultSettings(entry.path);
          } catch (e) {
            store.setError(`Could not restore vault "${entry.name}": ${String(e)}`);
          }
        }
      }
    } finally {
      store.setRegistryLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const createNewVault = useCallback(async (name: string, path: string, color?: string): Promise<VaultEntry> => {
    const resolvedColor = color ?? PRESET_COLORS[store.vaults.length % PRESET_COLORS.length];
    await flushTabs();
    const entry = await createVault(name, path, resolvedColor);
    await leaveVault();
    store.upsertVault(entry);
    store.setActiveVaultId(entry.id);
    store.setVaultPath(entry.path);
    await useVaultSettingsStore.getState().loadVaultSettings(entry.path);
    return entry;
  }, [store.vaults.length, flushTabs, leaveVault]); // eslint-disable-line react-hooks/exhaustive-deps

  const openExistingVault = useCallback(async (): Promise<VaultEntry | null> => {
    const path = await pickFolder();
    if (!path) return null;
    const entry = await registerVault(path);
    if (entry.path !== useVaultStore.getState().vaultPath) await leaveVault();
    store.upsertVault(entry);
    store.setActiveVaultId(entry.id);
    store.setVaultPath(entry.path);
    await useVaultSettingsStore.getState().loadVaultSettings(entry.path);
    return entry;
  }, [leaveVault]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchVault = useCallback(async (id: string) => {
    const entry = useVaultStore.getState().vaults.find((v) => v.id === id);
    if (!entry) return;
    store.setError(null);
    try {
      // Saved first so that a failure leaves the current vault untouched.
      await flushTabs();
      await openVault(entry.path);
      // Saves again: notes can be edited while the other vault is being indexed.
      if (entry.path !== useVaultStore.getState().vaultPath) await leaveVault();
      store.setActiveVaultId(id);
      store.setVaultPath(entry.path);
      await useVaultSettingsStore.getState().loadVaultSettings(entry.path);
    } catch (e) {
      store.setError(`Could not open vault "${entry.name}": ${String(e)}`);
    }
  }, [flushTabs, leaveVault]); // eslint-disable-line react-hooks/exhaustive-deps

  const renameVaultEntry = useCallback(async (id: string, name: string) => {
    await renameVault(id, name);
    const entry = useVaultStore.getState().vaults.find((v) => v.id === id);
    if (entry) store.upsertVault({ ...entry, name });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const removeVaultEntry = useCallback(async (id: string) => {
    const isActive = useVaultStore.getState().activeVaultId === id;
    store.setError(null);
    try {
      if (isActive) await leaveVault();
    } catch (e) {
      store.setError(String(e));
      return;
    }
    await removeVault(id);
    store.removeVaultById(id);
    if (isActive) {
      store.setActiveVaultId(null);
      store.setVaultPath(null);
      useVaultSettingsStore.getState().reset();
    }
  }, [leaveVault]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateVaultColorEntry = useCallback(async (id: string, color: string) => {
    await updateVaultColor(id, color);
    const entry = useVaultStore.getState().vaults.find((v) => v.id === id);
    if (entry) store.upsertVault({ ...entry, color });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const revealVaultEntry = useCallback((path: string) => revealVault(path), []);

  return {
    vaults: store.vaults,
    activeVaultId: store.activeVaultId,
    registryLoading: store.registryLoading,
    loadVaults,
    createNewVault,
    openExistingVault,
    switchVault,
    renameVaultEntry,
    updateVaultColorEntry,
    removeVaultEntry,
    revealVaultEntry,
  };
}
