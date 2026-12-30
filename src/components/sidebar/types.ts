import type { NoteListItem } from '../../types/note';

export interface NoteActions {
  activePath: string | null;
  onOpen: (note: NoteListItem) => void;
  onDelete: (note: NoteListItem) => void;
}
