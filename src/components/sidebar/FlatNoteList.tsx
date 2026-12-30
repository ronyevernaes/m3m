import { cn } from '../../lib/cn';
import { NoteListItem } from '../note/NoteListItem';
import type { NoteListItem as NoteListItemType } from '../../types/note';
import type { NoteActions } from './types';

interface FlatNoteListProps {
  notes: NoteListItemType[];
  actions: NoteActions;
  className?: string;
}

export function FlatNoteList({ notes, actions, className }: FlatNoteListProps) {
  return (
    <ul className={cn(className)}>
      {notes.map((note) => (
        <NoteListItem
          key={note.path}
          note={note}
          folderLabel={note.folder}
          isActive={actions.activePath === note.path}
          onSelect={() => actions.onOpen(note)}
          onDelete={() => actions.onDelete(note)}
        />
      ))}
    </ul>
  );
}
