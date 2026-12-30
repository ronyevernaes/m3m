import { cn } from '../../lib/cn';
import { Dialog } from '../ui/Dialog';
import type { VaultEntry } from '../../types/vault';

interface VaultPickerDialogProps {
  title: string;
  vaults: VaultEntry[];
  onPick: (vault: VaultEntry) => void;
  onClose: () => void;
  className?: string;
}

export function VaultPickerDialog({ title, vaults, onPick, onClose, className }: VaultPickerDialogProps) {
  return (
    <Dialog title={title} onClose={onClose} className={cn('gap-3', className)}>
      {vaults.length === 0 ? (
        <p className="text-sm text-foreground text-center">There is no other vault to move to.</p>
      ) : (
        <ul className="max-h-64 overflow-y-auto">
          {vaults.map((vault) => (
            <li key={vault.id}>
              <button
                type="button"
                onClick={() => onPick(vault)}
                className="w-full truncate rounded px-3 py-1.5 text-left text-sm text-foreground hover:bg-muted"
              >
                {vault.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
