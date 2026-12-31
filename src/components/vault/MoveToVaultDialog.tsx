import { useState } from 'react';
import { listFolders } from '../../lib/ipc';
import { useVaultMove, type VaultMovePreview } from '../../hooks/useVaultMove';
import { useVaultStore } from '../../store/vault';
import type { MoveItem } from '../../types/note';
import type { VaultEntry } from '../../types/vault';
import { FolderPickerDialog } from '../sidebar/FolderPickerDialog';
import { Dialog } from '../ui/Dialog';
import { VaultPickerDialog } from './VaultPickerDialog';
import { MoveSummaryDialog } from './MoveSummaryDialog';

interface MoveToVaultDialogProps {
  item: MoveItem;
  name: string;
  onClose: () => void;
  className?: string;
}

type Step =
  | { kind: 'vault' }
  | { kind: 'folder'; vault: VaultEntry; folders: string[] }
  | { kind: 'busy' }
  | { kind: 'confirm'; vault: VaultEntry; preview: VaultMovePreview }
  | { kind: 'failed'; message: string };

/** Choose a vault, then a folder in it, then confirm. */
export function MoveToVaultDialog({ item, name, onClose, className }: MoveToVaultDialogProps) {
  const { vaults, activeVaultId } = useVaultStore();
  const { preview, move } = useVaultMove();
  const [step, setStep] = useState<Step>({ kind: 'vault' });
  const [isMoving, setIsMoving] = useState(false);
  const title = `Move "${name}" to vault`;

  const fail = (err: unknown) => setStep({ kind: 'failed', message: String(err) });

  const pickVault = async (vault: VaultEntry) => {
    setStep({ kind: 'busy' });
    try {
      setStep({ kind: 'folder', vault, folders: ['', ...(await listFolders(vault.path))] });
    } catch (err) {
      fail(`"${vault.name}" is unavailable: ${String(err)}`);
    }
  };

  const pickFolder = async (vault: VaultEntry, folder: string) => {
    setStep({ kind: 'busy' });
    try {
      setStep({ kind: 'confirm', vault, preview: await preview({ item, vaultId: vault.id, folder }) });
    } catch (err) {
      fail(err);
    }
  };

  const confirm = async (request: VaultMovePreview) => {
    setIsMoving(true);
    try {
      await move(request);
      onClose();
    } catch (err) {
      fail(err);
    } finally {
      setIsMoving(false);
    }
  };

  if (step.kind === 'vault') {
    return (
      <VaultPickerDialog
        title={title}
        vaults={vaults.filter((v) => v.id !== activeVaultId)}
        onPick={pickVault}
        onClose={onClose}
        className={className}
      />
    );
  }

  if (step.kind === 'folder') {
    return (
      <FolderPickerDialog
        title={`Folder in ${step.vault.name}`}
        folders={step.folders}
        onPick={(folder) => pickFolder(step.vault, folder)}
        onClose={onClose}
        className={className}
      />
    );
  }

  if (step.kind === 'confirm') {
    return (
      <MoveSummaryDialog
        title={title}
        vaultName={step.vault.name}
        preview={step.preview}
        isMoving={isMoving}
        onConfirm={() => confirm(step.preview)}
        onClose={onClose}
        className={className}
      />
    );
  }

  return (
    <Dialog title={title} onClose={onClose} className={className}>
      <p className="text-sm text-foreground text-center break-words">
        {step.kind === 'busy' ? 'Checking…' : step.message}
      </p>
    </Dialog>
  );
}
