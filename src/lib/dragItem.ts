import { parentDir, remapPath } from './notePath';

/** What is being dragged in the tree. `folder` is where it currently is. */
export type DragItem =
  | { kind: 'note'; path: string; folder: string }
  | { kind: 'folder'; path: string; folder: string };

export const noteDrag = (path: string, folder: string): DragItem => ({ kind: 'note', path, folder });

export const folderDrag = (path: string): DragItem => ({ kind: 'folder', path, folder: parentDir(path) });

/** False for drops that would change nothing or move a folder into itself. */
export function canDrop(item: DragItem, target: string): boolean {
  if (item.folder === target) return false;
  return item.kind === 'note' || remapPath(target, item.path, '') === target;
}
