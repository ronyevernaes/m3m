import type { NoteListItem } from '../../types/note';

export interface NoteActions {
  activePath: string | null;
  onOpen: (note: NoteListItem) => void;
  onMove: (note: NoteListItem) => void;
  onMoveToVault: (note: NoteListItem) => void;
  onDelete: (note: NoteListItem) => void;
}

/** The folder name being typed, if any. */
export type FolderDraft =
  | { kind: 'create'; parent: string }
  | { kind: 'rename'; folder: string };

export interface FolderActions {
  draft: FolderDraft | null;
  setDraft: (draft: FolderDraft | null) => void;
  onCommitName: (name: string) => void;
  onMove: (folder: string) => void;
  onMoveToVault: (folder: string) => void;
  onDelete: (folder: string) => void;
}
