import { useMemo, useState } from 'react';
import { cn } from '../../lib/cn';
import { buildTree } from '../../lib/folderTree';
import { baseName, parentDir, remapPath } from '../../lib/notePath';
import { useUiStore } from '../../store/ui';
import { useVault } from '../../hooks/useVault';
import { useFolders } from '../../hooks/useFolders';
import { useDragAndDrop } from '../../hooks/useDragAndDrop';
import { useVaultStore } from '../../store/vault';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import type { MoveItem, NoteListItem } from '../../types/note';
import { NoteTree } from './NoteTree';
import { FlatNoteList } from './FlatNoteList';
import { ViewToggle } from './ViewToggle';
import { DeleteFolderDialog } from './DeleteFolderDialog';
import { FolderPickerDialog } from './FolderPickerDialog';
import { MoveToVaultDialog } from '../vault/MoveToVaultDialog';
import type { FolderActions, FolderDraft, NoteActions } from './types';

type Pending =
  | { kind: 'deleteNote'; note: NoteListItem }
  | { kind: 'moveNote'; note: NoteListItem }
  | { kind: 'deleteFolder'; folder: string }
  | { kind: 'moveFolder'; folder: string }
  | { kind: 'moveToVault'; item: MoveItem; name: string };

/** The vault's notes as a tree or a flat list, with folder and note actions. */
export function NoteBrowser({ className }: { className?: string }) {
  const { vaultPath, notes, currentNote, openNote, deleteNote } = useVault();
  const folders = useVaultStore((s) => s.folders);
  const { noteView, selectedTag, selectedFolder, setSelectedFolder, setFolderExpanded } = useUiStore();
  const folderOps = useFolders();
  const [draft, setDraft] = useState<FolderDraft | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const close = () => setPending(null);
  const dragAndDrop = useDragAndDrop((item, folder) => {
    if (item.kind === 'note') folderOps.moveNoteInto(item.path, folder);
    else folderOps.moveInto(item.path, folder);
  });

  const tree = useMemo(() => buildTree(folders, notes, selectedTag), [folders, notes, selectedTag]);

  const actions: NoteActions = {
    activePath: currentNote?.path ?? null,
    onOpen: (note) => openNote(note.path),
    onMove: (note) => setPending({ kind: 'moveNote', note }),
    onMoveToVault: (note) =>
      setPending({ kind: 'moveToVault', item: { kind: 'note', path: note.path }, name: note.title || 'Untitled' }),
    onDelete: (note) => setPending({ kind: 'deleteNote', note }),
  };

  const folderActions: FolderActions = {
    draft,
    setDraft,
    onCommitName: (name) => {
      setDraft(null);
      if (draft?.kind === 'create') folderOps.create(draft.parent, name);
      if (draft?.kind === 'rename') folderOps.rename(draft.folder, name);
    },
    onMove: (folder) => setPending({ kind: 'moveFolder', folder }),
    onMoveToVault: (folder) =>
      setPending({ kind: 'moveToVault', item: { kind: 'folder', path: folder }, name: baseName(folder) }),
    onDelete: (folder) => setPending({ kind: 'deleteFolder', folder }),
  };

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div className="flex items-center justify-between px-3 pt-2">
        {noteView === 'tree' ? (
          <Button
            intent="ghost"
            size="sm"
            className="px-2 py-0.5 text-xs"
            disabled={!vaultPath}
            onClick={() => {
              if (vaultPath && selectedFolder) setFolderExpanded(vaultPath, selectedFolder, true);
              setDraft({ kind: 'create', parent: selectedFolder });
            }}
          >
            + Folder
          </Button>
        ) : (
          <span />
        )}
        <ViewToggle />
      </div>
      <div
        data-tour="notes-list"
        className={cn(
          'flex-1 min-h-0 overflow-y-auto py-2',
          dragAndDrop.over === '' && 'bg-muted/50',
        )}
        {...(noteView === 'tree' && dragAndDrop.target(''))}
        onClick={(e) => {
          if (!(e.target as Element).closest('button, input')) setSelectedFolder('');
        }}
      >
        {noteView === 'tree' && vaultPath ? (
          <NoteTree node={tree} vaultPath={vaultPath} actions={actions} folderActions={folderActions} dragAndDrop={dragAndDrop} />
        ) : (
          <FlatNoteList
            notes={selectedTag ? notes.filter((n) => n.tags.includes(selectedTag)) : notes}
            actions={actions}
          />
        )}
      </div>

      <ConfirmDialog
        open={pending?.kind === 'deleteNote'}
        title="Delete note"
        message={`Delete "${(pending?.kind === 'deleteNote' && pending.note.title) || 'Untitled'}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (pending?.kind === 'deleteNote') await deleteNote(pending.note.path);
          close();
        }}
        onCancel={close}
      />

      {pending?.kind === 'deleteFolder' && vaultPath && (
        <DeleteFolderDialog
          vaultPath={vaultPath}
          folder={pending.folder}
          onConfirm={() => { close(); folderOps.remove(pending.folder); }}
          onCancel={close}
        />
      )}

      {pending?.kind === 'moveNote' && (
        <FolderPickerDialog
          title={`Move "${pending.note.title || 'Untitled'}" to…`}
          folders={['', ...folders].filter((f) => f !== pending.note.folder)}
          onPick={(folder) => { close(); folderOps.moveNoteInto(pending.note.path, folder); }}
          onClose={close}
        />
      )}

      {pending?.kind === 'moveToVault' && (
        <MoveToVaultDialog item={pending.item} name={pending.name} onClose={close} />
      )}

      {pending?.kind === 'moveFolder' && (
        <FolderPickerDialog
          title={`Move "${baseName(pending.folder)}" to…`}
          folders={['', ...folders].filter(
            (f) => f !== parentDir(pending.folder) && remapPath(f, pending.folder, '') === f,
          )}
          onPick={(parent) => { close(); folderOps.moveInto(pending.folder, parent); }}
          onClose={close}
        />
      )}
    </div>
  );
}
