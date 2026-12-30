import { useState } from 'react';
import { cn } from '../../lib/cn';

interface InlineNameInputProps {
  label: string;
  initialValue?: string;
  onCommit: (name: string) => void;
  onCancel: () => void;
  className?: string;
}

/** Enter commits, Escape or leaving the field cancels. */
export function InlineNameInput({ label, initialValue = '', onCommit, onCancel, className }: InlineNameInputProps) {
  const [value, setValue] = useState(initialValue);

  return (
    <input
      autoFocus
      aria-label={label}
      placeholder={label}
      value={value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setValue(e.target.value)}
      onBlur={onCancel}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel();
        if (e.key !== 'Enter') return;
        const name = value.trim();
        if (name && name !== initialValue) onCommit(name);
        else onCancel();
      }}
      className={cn(
        'w-full rounded-md border border-border bg-background px-3 py-1 text-sm text-heading',
        'focus:outline-none focus:ring-2 focus:ring-brand-500',
        className,
      )}
    />
  );
}
