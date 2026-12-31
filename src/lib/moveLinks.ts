import type { BacklinkItem, NoteListItem } from '../types/note';
import { extractWikilinkTitles, resolveLinksToIds } from './wikilinkSync';

export interface MovedNoteLinks {
  path: string;
  id: string;
  body: string;
  backlinks: BacklinkItem[];
}

export interface BrokenLinks {
  /** Links from notes that stay to notes that move. */
  incoming: number;
  /** Links from notes that move to notes that stay. */
  outgoing: number;
}

/** Links that stop resolving; links among the moved notes keep working. */
export function countBrokenLinks(moved: MovedNoteLinks[], notes: NoteListItem[]): BrokenLinks {
  const movedPaths = new Set(moved.map((n) => n.path));
  const movedIds = new Set(moved.map((n) => n.id));

  return {
    incoming: moved.reduce(
      (total, note) => total + note.backlinks.filter((b) => !movedPaths.has(b.path)).length,
      0,
    ),
    outgoing: moved.reduce((total, note) => {
      const targets = resolveLinksToIds(extractWikilinkTitles(note.body), notes);
      return total + targets.filter((id) => !movedIds.has(id)).length;
    }, 0),
  };
}
