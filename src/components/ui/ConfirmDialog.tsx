import { Button } from './Button';
import { Dialog } from './Dialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  className?: string;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
  className,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <Dialog title={title} onClose={onCancel} className={className}>
      <p className="text-sm text-foreground text-center">{message}</p>
      <div className="flex gap-3 pt-2">
        <Button intent="secondary" size="lg" className="flex-1" onClick={onCancel}>
          Cancel
        </Button>
        <Button intent="danger" size="lg" className="flex-1" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
