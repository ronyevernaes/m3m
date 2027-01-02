import { useCallback, useEffect, useRef } from 'react';
import { useVaultStore } from '../store/vault';
import { useUiStore } from '../store/ui';
import type { Note } from '../types/note';
import { listFolders, listNotes, readNote, writeNote, deleteNote as deleteNoteIpc } from '../lib/ipc';
import { parseNote, stringifyNote } from '../lib/frontmatter';
import { newUlid } from '../lib/ulid';
import { joinPath, noteFileName } from '../lib/notePath';
import { commitRename, findTab, needsSave, queueSave, writeTab } from '../lib/noteSaving';

interface SaveOptions {
  /** Replaces the stored body, which can lag behind the editor. */
  body?: string;
  commit?: boolean;
  /** Writes even when there is nothing unsaved. */
  force?: boolean;
}

export function useVault() {
  const store = useVaultStore();

  const loadNotes = useCallback(async () => {
    if (!store.vaultPath) return;
    store.setLoading(true);
    store.setError(null);
    try {
      const [items, folders] = await Promise.all([
        listNotes(store.vaultPath),
        listFolders(store.vaultPath),
      ]);
      store.setNotes(items);
      store.setFolders(folders);
    } catch (err) {
      store.setError(String(err));
    } finally {
      store.setLoading(false);
    }
  }, [store.vaultPath]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Saves one note. Committing also points other notes' links at its new title, which autosave
   * skips because the title may be half typed.
   */
  const saveNote = useCallback(
    (note: Note, { body, commit = true, force = false }: SaveOptions = {}) =>
      queueSave(async () => {
        // An earlier save in the queue may have renamed or cleaned the note.
        const tab = findTab(note);
        const source = tab?.note ?? note;
        const pending = commit && tab?.linkedTitle !== undefined;
        if (!force && tab && !tab.isDirty && !pending) return;

        await writeTab(source, body);
        await loadNotes();
        if (pending && (await commitRename(source))) await loadNotes();
      }),
    [loadNotes],
  );

  const saveCurrentNote = useCallback(
    async (body?: string, { commit = true }: { commit?: boolean } = {}) => {
      const { currentNote, setLoading, setError } = useVaultStore.getState();
      if (!currentNote) return;
      setLoading(true);
      setError(null);
      try {
        await saveNote(currentNote, { body, commit, force: true });
      } catch (err) {
        setError(String(err));
      } finally {
        setLoading(false);
      }
    },
    [saveNote],
  );

  const saveNoteTab = useCallback(
    async (note: Note) => {
      const { setError } = useVaultStore.getState();
      setError(null);
      try {
        await saveNote(note);
      } catch (err) {
        setError(String(err));
      }
    },
    [saveNote],
  );

  const saveNoteTabRef = useRef(saveNoteTab);
  useEffect(() => { saveNoteTabRef.current = saveNoteTab; }, [saveNoteTab]);

  const saveCurrentNoteRef = useRef(saveCurrentNote);
  useEffect(() => { saveCurrentNoteRef.current = saveCurrentNote; }, [saveCurrentNote]);

  const openNote = useCallback(async (path: string) => {
    const { openTabs, activeTabPath, openTab, setLoading, setError } = useVaultStore.getState();
    if (activeTabPath === path) return;
    const existingTab = openTabs.find((t) => t.note.path === path);
    if (existingTab) {
      openTab(existingTab.note);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const raw = await readNote(path);
      const note = parseNote(raw.content, raw.path);
      openTab(note);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const closeTab = useCallback(async (path: string) => {
    const { openTabs } = useVaultStore.getState();
    const tab = openTabs.find((t) => t.note.path === path);
    if (tab && needsSave(tab)) {
      await saveNoteTabRef.current(tab.note);
    }
    // Saving may have renamed the file.
    useVaultStore.getState().closeTab((tab && findTab(tab.note)?.note.path) ?? path);
  }, []);

  const saveAllDirtyTabs = useCallback(async () => {
    const { openTabs } = useVaultStore.getState();
    await Promise.all(openTabs.filter(needsSave).map((t) => saveNoteTabRef.current(t.note)));
  }, []);

  const newNote = useCallback(
    async (title = 'Untitled') => {
      const { vaultPath, setLoading, setError, openTab } = useVaultStore.getState();
      if (!vaultPath) {
        setError('Cannot create note: vault path is not set');
        return;
      }
      setError(null);

      try {
        const id = newUlid();
        const { selectedFolder: selected, setFolderExpanded } = useUiStore.getState();
        // It may have been removed outside the app; do not recreate it.
        const selectedFolder = useVaultStore.getState().folders.includes(selected) ? selected : '';
        if (selectedFolder) setFolderExpanded(vaultPath, selectedFolder, true);
        const notePath = joinPath(joinPath(vaultPath, selectedFolder), noteFileName(title, id));

        const now = new Date().toISOString();
        const blankNote = parseNote('', notePath);
        const noteWithMeta = {
          ...blankNote,
          frontmatter: { ...blankNote.frontmatter, id, title, created: now, modified: now },
          body: '',
        };
        const rawContent = stringifyNote(noteWithMeta);
        const savedNote = parseNote(rawContent, notePath);

        // Show editor immediately — don't wait for disk write
        openTab(savedNote);

        setLoading(true);
        await writeNote(notePath, rawContent);
        await loadNotes();
      } catch (err) {
        setError(String(err));
      } finally {
        setLoading(false);
      }
    },
    [loadNotes],
  );

  const deleteNote = useCallback(async (path: string) => {
    const { setError, removeNoteByPath, closeTab: storeCloseTab } = useVaultStore.getState();
    setError(null);
    try {
      await deleteNoteIpc(path);
      removeNoteByPath(path);
      storeCloseTab(path);
    } catch (err) {
      setError(String(err));
    }
  }, []);

  return {
    vaultPath: store.vaultPath,
    notes: store.notes,
    currentNote: store.currentNote,
    isDirty: store.isDirty,
    isLoading: store.isLoading,
    error: store.error,
    openTabs: store.openTabs,
    activeTabPath: store.activeTabPath,
    setVaultPath: store.setVaultPath,
    updateCurrentNoteBody: store.updateCurrentNoteBody,
    updateCurrentNoteTitle: store.updateCurrentNoteTitle,
    updateCurrentNoteFrontmatterKey: store.updateCurrentNoteFrontmatterKey,
    deleteCurrentNoteFrontmatterKey: store.deleteCurrentNoteFrontmatterKey,
    loadNotes,
    openNote,
    saveCurrentNote,
    saveAllDirtyTabs,
    closeTab,
    switchTab: store.setActiveTab,
    newNote,
    deleteNote,
  };
}
