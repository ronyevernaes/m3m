import { invoke } from '@tauri-apps/api/core';
import type { NoteListItem, SearchResult, BacklinkItem, FolderStats, MoveItem, MovePlan } from '../types/note';
import type { VaultEntry, VaultList } from '../types/vault';
import type { AppSettings, VaultSettings } from '../types/settings';

export const listNotes = (vaultPath: string) =>
  invoke<NoteListItem[]>('list_notes', { vaultPath });

export const listFolders = (vaultPath: string) =>
  invoke<string[]>('list_folders', { vaultPath });

export const createFolder = (vaultPath: string, folder: string) =>
  invoke<void>('create_folder', { vaultPath, folder });

export const moveFolder = (vaultPath: string, from: string, to: string) =>
  invoke<void>('move_folder', { vaultPath, from, to });

export const deleteFolder = (vaultPath: string, folder: string) =>
  invoke<void>('delete_folder', { vaultPath, folder });

export const inspectFolder = (vaultPath: string, folder: string) =>
  invoke<FolderStats>('inspect_folder', { vaultPath, folder });

export const moveNote = (vaultPath: string, path: string, folder: string) =>
  invoke<string>('move_note', { vaultPath, path, folder });

export const checkVaultMove = (vaultPath: string, item: MoveItem, targetVaultId: string, targetFolder: string) =>
  invoke<MovePlan>('check_vault_move', { vaultPath, item, targetVaultId, targetFolder });

export const moveToVault = (vaultPath: string, item: MoveItem, targetVaultId: string, targetFolder: string) =>
  invoke<void>('move_to_vault', { vaultPath, item, targetVaultId, targetFolder });

export const readNote = (path: string) =>
  invoke<{ path: string; content: string }>('read_note', { path });

export const writeNote = (path: string, content: string) =>
  invoke<string>('write_note', { path, content });

export const createNote = (vaultPath: string, title: string) =>
  invoke<{ path: string; content: string }>('create_note', { vaultPath, title });

export const renameNote = (oldPath: string, newPath: string) =>
  invoke<void>('rename_note', { oldPath, newPath });

export const renameWikilinks = (vaultPath: string, notePath: string, oldTitle: string, newTitle: string) =>
  invoke<string[]>('rename_wikilinks', { vaultPath, notePath, oldTitle, newTitle });

export const deleteNote = (path: string) =>
  invoke<void>('delete_note', { path });

export const openVault = (vaultPath: string) =>
  invoke<number>('open_vault', { vaultPath });

export const searchNotes = (query: string, limit = 20) =>
  invoke<SearchResult[]>('search_notes', { query, limit });

export const getBacklinks = (noteId: string) =>
  invoke<BacklinkItem[]>('get_backlinks', { noteId });

export const listVaults = () =>
  invoke<VaultList>('list_vaults');

export const createVault = (name: string, path: string, color: string) =>
  invoke<VaultEntry>('create_vault', { name, path, color });

export const registerVault = (path: string) =>
  invoke<VaultEntry>('register_vault', { path });

export const renameVault = (id: string, name: string) =>
  invoke<void>('rename_vault', { id, name });

export const removeVault = (id: string) =>
  invoke<void>('remove_vault', { id });

export const closeVault = () =>
  invoke<void>('close_vault');

export const revealVault = (path: string) =>
  invoke<void>('reveal_vault', { path });

export const pickFolder = () =>
  invoke<string | null>('pick_folder');

export const getSettings = () =>
  invoke<AppSettings>('get_settings');

export const saveSettings = (settings: AppSettings) =>
  invoke<void>('save_settings', { settings });

export const getVaultSettings = (vaultPath: string) =>
  invoke<VaultSettings>('get_vault_settings', { vaultPath });

export const saveVaultSettings = (vaultPath: string, settings: VaultSettings) =>
  invoke<void>('save_vault_settings', { vaultPath, settings });

export const updateVaultColor = (id: string, color: string) =>
  invoke<void>('update_vault_color', { id, color });

export const openUrl = (url: string) => {
  const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  return invoke<void>('plugin:opener|open_url', { url: normalized, with: null });
};
