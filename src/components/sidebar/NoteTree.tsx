import { cn } from '../../lib/cn';
import { useUiStore } from '../../store/ui';
import type { FolderNode } from '../../lib/folderTree';
import { folderDrag, noteDrag } from '../../lib/dragItem';
import type { DragAndDrop } from '../../hooks/useDragAndDrop';
import { NoteListItem } from '../note/NoteListItem';
import { InlineNameInput } from '../ui/InlineNameInput';
import { FolderRow } from './FolderRow';
import type { FolderActions, NoteActions } from './types';

interface NoteTreeProps {
  node: FolderNode;
  vaultPath: string;
  actions: NoteActions;
  folderActions: FolderActions;
  dragAndDrop: DragAndDrop;
  className?: string;
}

/** The contents of one folder: subfolders first, then notes. */
export function NoteTree({ node, vaultPath, actions, folderActions, dragAndDrop, className }: NoteTreeProps) {
  const { expandedFolders, setFolderExpanded, selectedFolder, setSelectedFolder } = useUiStore();
  const expanded = expandedFolders[vaultPath] ?? [];
  const { draft, setDraft, onCommitName, onMove, onMoveToVault, onDelete } = folderActions;
  const cancel = () => setDraft(null);

  return (
    <ul className={cn(className)}>
      {draft?.kind === 'create' && draft.parent === node.path && (
        <li className="px-3 py-1">
          <InlineNameInput label="New folder name" onCommit={onCommitName} onCancel={cancel} />
        </li>
      )}
      {node.folders.map((folder) => {
        const isExpanded = expanded.includes(folder.path);
        return (
          // The whole branch accepts drops, so dropping among a folder's notes works.
          <li key={folder.path} {...dragAndDrop.target(folder.path)}>
            {draft?.kind === 'rename' && draft.folder === folder.path ? (
              <div className="px-3 py-1">
                <InlineNameInput
                  label="Folder name"
                  initialValue={folder.name}
                  onCommit={onCommitName}
                  onCancel={cancel}
                />
              </div>
            ) : (
              <FolderRow
                {...dragAndDrop.source(folderDrag(folder.path))}
                isDropTarget={dragAndDrop.over === folder.path}
                name={folder.name}
                isExpanded={isExpanded}
                isSelected={selectedFolder === folder.path}
                onClick={() => {
                  setSelectedFolder(folder.path);
                  setFolderExpanded(vaultPath, folder.path, !isExpanded);
                }}
                menu={[
                  {
                    label: 'New folder',
                    onSelect: () => {
                      setFolderExpanded(vaultPath, folder.path, true);
                      setDraft({ kind: 'create', parent: folder.path });
                    },
                  },
                  { label: 'Rename', onSelect: () => setDraft({ kind: 'rename', folder: folder.path }) },
                  { label: 'Move to…', onSelect: () => onMove(folder.path) },
                  { label: 'Move to vault…', onSelect: () => onMoveToVault(folder.path) },
                  { label: 'Delete', onSelect: () => onDelete(folder.path), isDanger: true },
                ]}
              />
            )}
            {isExpanded && (
              <NoteTree
                node={folder}
                vaultPath={vaultPath}
                actions={actions}
                folderActions={folderActions}
                dragAndDrop={dragAndDrop}
                className="pl-3"
              />
            )}
          </li>
        );
      })}
      {node.notes.map((note) => (
        <NoteListItem
          key={note.path}
          note={note}
          actions={actions}
          {...dragAndDrop.source(noteDrag(note.path, note.folder))}
        />
      ))}
    </ul>
  );
}
