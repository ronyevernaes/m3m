import { useEffect, useState } from 'react';
import { inspectFolder } from '../../lib/ipc';
import { baseName } from '../../lib/notePath';
import { plural } from '../../lib/plural';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import type { FolderStats } from '../../types/note';

interface DeleteFolderDialogProps {
  vaultPath: string;
  folder: string;
  onConfirm: () => void;
  onCancel: () => void;
  className?: string;
}

/** Confirms a folder deletion once its contents have been counted. */
export function DeleteFolderDialog({ vaultPath, folder, onConfirm, onCancel, className }: DeleteFolderDialogProps) {
  const [stats, setStats] = useState<FolderStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    inspectFolder(vaultPath, folder).then(setStats, (err) => setError(String(err)));
  }, [vaultPath, folder]);

  if (!stats && !error) return null;

  const others = stats?.otherFileCount
    ? ` It also contains ${plural(stats.otherFileCount, 'file')} that ${stats.otherFileCount === 1 ? 'is not a note' : 'are not notes'}.`
    : '';

  return (
    <ConfirmDialog
      open
      title="Delete folder"
      message={
        error ??
        `Move "${baseName(folder)}" and its ${plural(stats!.noteCount, 'note')} to the trash?${others}`
      }
      confirmLabel="Delete"
      onConfirm={error ? onCancel : onConfirm}
      onCancel={onCancel}
      className={className}
    />
  );
}
