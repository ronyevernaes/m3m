import type { LiHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { Menu } from '../ui/Menu';
import type { NoteListItem as NoteListItemType } from '../../types/note';
import type { NoteActions } from '../sidebar/types';

interface NoteListItemProps extends LiHTMLAttributes<HTMLLIElement> {
  note: NoteListItemType;
  actions: NoteActions;
  /** Shown under the title when the list mixes folders. */
  folderLabel?: string;
}

export function NoteListItem({ note, actions, folderLabel, className, ...props }: NoteListItemProps) {
  const title = note.title || 'Untitled';

  return (
    <li className={cn('group relative', className)} {...props}>
      <button
        onClick={() => actions.onOpen(note)}
        className={cn(
          'w-full text-left px-4 py-1.5 text-sm font-normal pr-8',
          'transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-inset',
          actions.activePath === note.path
            ? 'bg-accent-subtle text-accent'
            : 'text-foreground hover:bg-muted hover:text-foreground',
        )}
      >
        <span className="block truncate">{title}</span>
        {folderLabel && (
          <span className="block truncate text-xs text-foreground/50">{folderLabel}</span>
        )}
      </button>
      <Menu
        label={`Actions for "${title}"`}
        className="absolute right-1 top-1"
        items={[
          { label: 'Move to…', onSelect: () => actions.onMove(note) },
          { label: 'Move to vault…', onSelect: () => actions.onMoveToVault(note) },
          { label: 'Delete', onSelect: () => actions.onDelete(note), isDanger: true },
        ]}
      />
    </li>
  );
}
