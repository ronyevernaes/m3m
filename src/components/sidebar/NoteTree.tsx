import { cn } from '../../lib/cn';
import { useUiStore } from '../../store/ui';
import type { FolderNode } from '../../lib/folderTree';
import { NoteListItem } from '../note/NoteListItem';
import { FolderRow } from './FolderRow';
import type { NoteActions } from './types';

interface NoteTreeProps {
  node: FolderNode;
  vaultPath: string;
  actions: NoteActions;
  className?: string;
}

/** The contents of one folder: subfolders first, then notes. */
export function NoteTree({ node, vaultPath, actions, className }: NoteTreeProps) {
  const { expandedFolders, setFolderExpanded, selectedFolder, setSelectedFolder } = useUiStore();
  const expanded = expandedFolders[vaultPath] ?? [];

  return (
    <ul className={cn(className)}>
      {node.folders.map((folder) => {
        const isExpanded = expanded.includes(folder.path);
        return (
          <li key={folder.path}>
            <FolderRow
              name={folder.name}
              isExpanded={isExpanded}
              isSelected={selectedFolder === folder.path}
              onClick={() => {
                setSelectedFolder(folder.path);
                setFolderExpanded(vaultPath, folder.path, !isExpanded);
              }}
            />
            {isExpanded && (
              <NoteTree node={folder} vaultPath={vaultPath} actions={actions} className="pl-3" />
            )}
          </li>
        );
      })}
      {node.notes.map((note) => (
        <NoteListItem
          key={note.path}
          note={note}
          isActive={actions.activePath === note.path}
          onSelect={() => actions.onOpen(note)}
          onDelete={() => actions.onDelete(note)}
        />
      ))}
    </ul>
  );
}
