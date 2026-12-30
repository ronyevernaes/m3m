import { useMemo, useState } from 'react';
import { cn } from '../../lib/cn';
import { buildTree } from '../../lib/folderTree';
import { useUiStore } from '../../store/ui';
import { useVault } from '../../hooks/useVault';
import { useVaultStore } from '../../store/vault';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import type { NoteListItem } from '../../types/note';
import { NoteTree } from './NoteTree';
import { FlatNoteList } from './FlatNoteList';
import { ViewToggle } from './ViewToggle';
import type { NoteActions } from './types';

/** The vault's notes as a tree or a flat list. */
export function NoteBrowser({ className }: { className?: string }) {
  const { vaultPath, notes, currentNote, openNote, deleteNote } = useVault();
  const folders = useVaultStore((s) => s.folders);
  const { noteView, selectedTag, setSelectedFolder } = useUiStore();
  const [noteToDelete, setNoteToDelete] = useState<NoteListItem | null>(null);

  const tree = useMemo(() => buildTree(folders, notes, selectedTag), [folders, notes, selectedTag]);

  const actions: NoteActions = {
    activePath: currentNote?.path ?? null,
    onOpen: (note) => openNote(note.path),
    onDelete: setNoteToDelete,
  };

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <ViewToggle className="justify-end px-3 pt-2" />
      <div
        data-tour="notes-list"
        className="flex-1 min-h-0 overflow-y-auto py-2"
        onClick={(e) => {
          if (!(e.target as Element).closest('button')) setSelectedFolder('');
        }}
      >
        {noteView === 'tree' && vaultPath ? (
          <NoteTree node={tree} vaultPath={vaultPath} actions={actions} />
        ) : (
          <FlatNoteList
            notes={selectedTag ? notes.filter((n) => n.tags.includes(selectedTag)) : notes}
            actions={actions}
          />
        )}
      </div>

      <ConfirmDialog
        open={noteToDelete !== null}
        title="Delete note"
        message={`Delete "${noteToDelete?.title || 'Untitled'}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (noteToDelete) await deleteNote(noteToDelete.path);
          setNoteToDelete(null);
        }}
        onCancel={() => setNoteToDelete(null)}
      />
    </div>
  );
}
