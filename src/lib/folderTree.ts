import type { NoteListItem } from '../types/note';
import { baseName, parentDir } from './notePath';

export interface FolderNode {
  /** Vault-relative, `/`-separated; empty for the root. */
  path: string;
  name: string;
  folders: FolderNode[];
  notes: NoteListItem[];
}

const createNode = (path: string): FolderNode => ({
  path,
  name: baseName(path),
  folders: [],
  notes: [],
});

/** Builds the vault tree. With a tag, only matching notes and their folders remain. */
export function buildTree(folders: string[], notes: NoteListItem[], tag: string | null): FolderNode {
  const root = createNode('');
  const nodes = new Map([['', root]]);

  const nodeFor = (path: string): FolderNode => {
    const existing = nodes.get(path);
    if (existing) return existing;
    const node = createNode(path);
    nodes.set(path, node);
    nodeFor(parentDir(path)).folders.push(node);
    return node;
  };

  folders.forEach(nodeFor);
  notes
    .filter((note) => !tag || note.tags.includes(tag))
    .forEach((note) => nodeFor(note.folder).notes.push(note));

  const tidy = (node: FolderNode): FolderNode => ({
    ...node,
    folders: node.folders
      .map(tidy)
      .filter((f) => !tag || f.notes.length > 0 || f.folders.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name)),
  });

  return tidy(root);
}
