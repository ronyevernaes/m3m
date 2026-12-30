import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { useUiStore, type NoteView } from '../../store/ui';

const option = cva(
  [
    'rounded px-2 py-0.5 text-xs font-medium transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
  ],
  {
    variants: {
      active: {
        true: 'bg-muted text-heading',
        false: 'text-foreground/60 hover:text-heading',
      },
    },
  },
);

const VIEWS: { value: NoteView; label: string }[] = [
  { value: 'tree', label: 'Tree' },
  { value: 'flat', label: 'Flat' },
];

export function ViewToggle({ className }: { className?: string }) {
  const { noteView, setNoteView } = useUiStore();

  return (
    <div role="group" aria-label="Note view" className={cn('flex gap-1', className)}>
      {VIEWS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={noteView === value}
          onClick={() => setNoteView(value)}
          className={option({ active: noteView === value })}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
