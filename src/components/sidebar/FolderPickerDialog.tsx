import { useState } from 'react';
import { cn } from '../../lib/cn';
import { Dialog } from '../ui/Dialog';
import { FormInput } from '../ui/FormInput';

interface FolderPickerDialogProps {
  title: string;
  /** Vault-relative folder paths; `""` is the root. */
  folders: string[];
  onPick: (folder: string) => void;
  onClose: () => void;
  className?: string;
}

const ROOT_LABEL = 'Vault root';

export function FolderPickerDialog({ title, folders, onPick, onClose, className }: FolderPickerDialogProps) {
  const [query, setQuery] = useState('');
  const matches = folders.filter((folder) =>
    (folder || ROOT_LABEL).toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <Dialog title={title} onClose={onClose} className={cn('gap-3', className)}>
      <FormInput
        autoFocus
        aria-label="Search folders"
        placeholder="Search folders"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && matches.length > 0) onPick(matches[0]); }}
      />
      <ul className="max-h-64 overflow-y-auto">
        {matches.map((folder) => (
          <li key={folder}>
            <button
              type="button"
              onClick={() => onPick(folder)}
              className="w-full truncate rounded px-3 py-1.5 text-left text-sm text-foreground hover:bg-muted"
            >
              {folder || ROOT_LABEL}
            </button>
          </li>
        ))}
        {matches.length === 0 && <li className="px-3 py-1.5 text-sm text-neutral-400">No folders</li>}
      </ul>
    </Dialog>
  );
}
