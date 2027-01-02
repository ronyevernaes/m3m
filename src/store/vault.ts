import { create } from 'zustand';
import type { Note, NoteListItem, Frontmatter } from '../types/note';
import type { VaultEntry } from '../types/vault';
import { remapPath } from '../lib/notePath';

export interface OpenTab {
  note: Note;
  isDirty: boolean;
  /** The title other notes still link to, while a rename awaits being applied to them. */
  linkedTitle?: string;
}

interface VaultState {
  vaultPath: string | null;
  notes: NoteListItem[];
  folders: string[];
  currentNote: Note | null;
  isDirty: boolean;
  isLoading: boolean;
  error: string | null;

  openTabs: OpenTab[];
  activeTabPath: string | null;
  /** Bumped when the open note is replaced from disk, so the editor reloads it. */
  contentRevision: number;

  vaults: VaultEntry[];
  activeVaultId: string | null;
  registryLoading: boolean;

  setVaultPath: (path: string | null) => void;
  setNotes: (notes: NoteListItem[]) => void;
  setFolders: (folders: string[]) => void;
  setCurrentNote: (note: Note | null) => void;
  updateCurrentNoteBody: (body: string) => void;
  updateCurrentNoteTitle: (title: string) => void;
  updateCurrentNoteFrontmatterKey: (key: string, value: unknown) => void;
  deleteCurrentNoteFrontmatterKey: (key: string) => void;
  addTagToCurrentNote: (tag: string) => void;
  removeTagFromCurrentNote: (tag: string) => void;
  markClean: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  openTab: (note: Note) => void;
  closeTab: (path: string) => void;
  setActiveTab: (path: string) => void;
  /** Applies a save of `source`, keeping any edits made while it was being written. */
  completeSave: (source: Note, saved: Note) => void;
  /** Replaces a clean tab's note with a newer one from disk. */
  reloadTabNote: (note: Note) => void;
  /** Records that other notes now link to the open note as `title`. */
  settleRename: (path: string, title: string) => void;

  setVaults: (vaults: VaultEntry[]) => void;
  setActiveVaultId: (id: string | null) => void;
  upsertVault: (entry: VaultEntry) => void;
  removeVaultById: (id: string) => void;
  removeNoteByPath: (path: string) => void;
  /** Closes, without saving, the tabs of notes at or under a removed path. */
  closeTabsUnder: (path: string) => void;
  /** Closes every tab without saving, and leaves the vault they belong to. */
  closeAllTabs: () => void;
  /** Reopens tabs ahead of any opened in the meantime, which stay active. */
  restoreTabs: (notes: Note[], activePath: string | null) => void;
  /** Follows a moved note or folder in the open tabs. */
  remapPaths: (from: string, to: string) => void;
  setRegistryLoading: (loading: boolean) => void;
}

export const useVaultStore = create<VaultState>((set, get) => ({
  vaultPath: null,
  notes: [],
  folders: [],
  currentNote: null,
  isDirty: false,
  isLoading: false,
  error: null,

  openTabs: [],
  activeTabPath: null,
  contentRevision: 0,

  vaults: [],
  activeVaultId: null,
  registryLoading: true,

  setVaultPath: (path) => set({ vaultPath: path }),
  setNotes: (notes) => set({ notes }),
  setFolders: (folders) => set({ folders }),

  setCurrentNote: (note) =>
    set((state) => {
      if (!note) return { currentNote: null, isDirty: false };
      return {
        currentNote: note,
        isDirty: false,
        activeTabPath: note.path,
        openTabs: state.openTabs.map((t) =>
          t.note.path === state.activeTabPath ? { ...t, note, isDirty: false } : t
        ),
      };
    }),

  updateCurrentNoteBody: (body) =>
    set((state) => {
      if (!state.currentNote) return {};
      const updatedNote = { ...state.currentNote, body };
      return {
        currentNote: updatedNote,
        isDirty: true,
        openTabs: state.openTabs.map((t) =>
          t.note.path === state.activeTabPath ? { ...t, note: updatedNote, isDirty: true } : t
        ),
      };
    }),

  updateCurrentNoteTitle: (title) =>
    set((state) => {
      if (!state.currentNote) return {};
      const updatedNote = {
        ...state.currentNote,
        frontmatter: { ...state.currentNote.frontmatter, title },
      };
      return {
        currentNote: updatedNote,
        isDirty: true,
        openTabs: state.openTabs.map((t) =>
          t.note.path === state.activeTabPath
            ? {
                ...t,
                note: updatedNote,
                isDirty: true,
                linkedTitle: t.linkedTitle ?? t.note.frontmatter.title,
              }
            : t
        ),
      };
    }),

  updateCurrentNoteFrontmatterKey: (key, value) =>
    set((state) => {
      if (!state.currentNote) return {};
      const updatedNote = {
        ...state.currentNote,
        frontmatter: { ...state.currentNote.frontmatter, [key]: value },
      };
      return {
        currentNote: updatedNote,
        isDirty: true,
        openTabs: state.openTabs.map((t) =>
          t.note.path === state.activeTabPath ? { ...t, note: updatedNote, isDirty: true } : t
        ),
      };
    }),

  deleteCurrentNoteFrontmatterKey: (key) =>
    set((state) => {
      if (!state.currentNote) return {};
      const { [key]: _, ...rest } = state.currentNote.frontmatter;
      const updatedNote = {
        ...state.currentNote,
        frontmatter: rest as Frontmatter,
      };
      return {
        currentNote: updatedNote,
        isDirty: true,
        openTabs: state.openTabs.map((t) =>
          t.note.path === state.activeTabPath ? { ...t, note: updatedNote, isDirty: true } : t
        ),
      };
    }),

  addTagToCurrentNote: (tag) =>
    set((state) => {
      if (!state.currentNote) return {};
      const existing = state.currentNote.frontmatter.tags;
      if (existing.includes(tag)) return {};
      const updatedNote = {
        ...state.currentNote,
        frontmatter: { ...state.currentNote.frontmatter, tags: [...existing, tag] },
      };
      return {
        currentNote: updatedNote,
        isDirty: true,
        openTabs: state.openTabs.map((t) =>
          t.note.path === state.activeTabPath ? { ...t, note: updatedNote, isDirty: true } : t
        ),
      };
    }),

  removeTagFromCurrentNote: (tag) =>
    set((state) => {
      if (!state.currentNote) return {};
      const updatedNote = {
        ...state.currentNote,
        frontmatter: {
          ...state.currentNote.frontmatter,
          tags: state.currentNote.frontmatter.tags.filter((t) => t !== tag),
        },
      };
      return {
        currentNote: updatedNote,
        isDirty: true,
        openTabs: state.openTabs.map((t) =>
          t.note.path === state.activeTabPath ? { ...t, note: updatedNote, isDirty: true } : t
        ),
      };
    }),

  markClean: () =>
    set((state) => ({
      isDirty: false,
      openTabs: state.openTabs.map((t) =>
        t.note.path === state.activeTabPath ? { ...t, isDirty: false } : t
      ),
    })),

  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  openTab: (note) =>
    set((state) => {
      const existing = state.openTabs.find((t) => t.note.path === note.path);
      if (existing) {
        return {
          activeTabPath: note.path,
          currentNote: existing.note,
          isDirty: existing.isDirty,
        };
      }
      return {
        openTabs: [...state.openTabs, { note, isDirty: false }],
        activeTabPath: note.path,
        currentNote: note,
        isDirty: false,
      };
    }),

  closeTab: (path) =>
    set((state) => {
      const newTabs = state.openTabs.filter((t) => t.note.path !== path);
      if (state.activeTabPath !== path) {
        return { openTabs: newTabs };
      }
      const closedIndex = state.openTabs.findIndex((t) => t.note.path === path);
      const nextTab = newTabs[closedIndex] ?? newTabs[closedIndex - 1] ?? null;
      return {
        openTabs: newTabs,
        activeTabPath: nextTab?.note.path ?? null,
        currentNote: nextTab?.note ?? null,
        isDirty: nextTab?.isDirty ?? false,
      };
    }),

  setActiveTab: (path) =>
    set((state) => {
      const tab = state.openTabs.find((t) => t.note.path === path);
      if (!tab) return {};
      return { activeTabPath: path, currentNote: tab.note, isDirty: tab.isDirty };
    }),

  completeSave: (source, saved) =>
    set((state) => {
      const isSource = (note: Note | null) => note?.path === source.path;
      const tab = state.openTabs.find((t) => isSource(t.note));
      const latest = tab?.note ?? (isSource(state.currentNote) ? state.currentNote : null);
      if (!latest) return {};
      const edited = latest !== source;
      const note = edited ? { ...latest, path: saved.path } : saved;
      return {
        openTabs: state.openTabs.map((t) => (t === tab ? { ...t, note, isDirty: edited } : t)),
        ...(isSource(state.currentNote) ? { currentNote: note, isDirty: edited } : {}),
        ...(state.activeTabPath === source.path ? { activeTabPath: note.path } : {}),
      };
    }),

  reloadTabNote: (note) =>
    set((state) => {
      const openTabs = state.openTabs.map((t) =>
        t.note.path === note.path ? { ...t, note } : t
      );
      if (state.activeTabPath !== note.path) return { openTabs };
      return { openTabs, currentNote: note, contentRevision: state.contentRevision + 1 };
    }),

  settleRename: (path, title) =>
    set((state) => ({
      openTabs: state.openTabs.map((t) =>
        t.note.path === path
          ? { ...t, linkedTitle: t.note.frontmatter.title === title ? undefined : title }
          : t
      ),
    })),

  setVaults: (vaults) => set({ vaults }),
  setActiveVaultId: (id) => set({ activeVaultId: id }),
  upsertVault: (entry) =>
    set((state) => {
      const exists = state.vaults.some((v) => v.id === entry.id);
      return {
        vaults: exists
          ? state.vaults.map((v) => (v.id === entry.id ? entry : v))
          : [...state.vaults, entry],
      };
    }),
  removeVaultById: (id) =>
    set((state) => ({ vaults: state.vaults.filter((v) => v.id !== id) })),
  removeNoteByPath: (path) =>
    set((state) => ({ notes: state.notes.filter((n) => n.path !== path) })),
  setRegistryLoading: (loading) => set({ registryLoading: loading }),
  closeTabsUnder: (path) =>
    get()
      .openTabs.map((t) => t.note.path)
      .filter((tabPath) => remapPath(tabPath, path, '') !== tabPath)
      .forEach(get().closeTab),
  closeAllTabs: () =>
    set({ vaultPath: null, openTabs: [], activeTabPath: null, currentNote: null, isDirty: false }),
  restoreTabs: (notes, activePath) =>
    set((state) => {
      const open = new Set(state.openTabs.map((t) => t.note.path));
      const restored = notes
        .filter((note) => !open.has(note.path))
        .map((note) => ({ note, isDirty: false }));
      const openTabs = [...restored, ...state.openTabs];
      if (state.activeTabPath) return { openTabs };
      const tab = openTabs.find((t) => t.note.path === activePath) ?? openTabs[0];
      if (!tab) return {};
      return { openTabs, activeTabPath: tab.note.path, currentNote: tab.note, isDirty: tab.isDirty };
    }),
  remapPaths: (from, to) =>
    set((state) => {
      const moved = (note: Note) => ({ ...note, path: remapPath(note.path, from, to) });
      return {
        openTabs: state.openTabs.map((t) => ({ ...t, note: moved(t.note) })),
        currentNote: state.currentNote && moved(state.currentNote),
        activeTabPath: state.activeTabPath && remapPath(state.activeTabPath, from, to),
      };
    }),
}));
