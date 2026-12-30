import { plural } from '../../lib/plural';
import type { VaultMovePreview } from '../../hooks/useVaultMove';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';

interface MoveSummaryDialogProps {
  title: string;
  vaultName: string;
  preview: VaultMovePreview;
  isMoving: boolean;
  onConfirm: () => void;
  onClose: () => void;
  className?: string;
}

/** What a move to another vault will do, or why it cannot happen. */
export function MoveSummaryDialog({
  title,
  vaultName,
  preview,
  isMoving,
  onConfirm,
  onClose,
  className,
}: MoveSummaryDialogProps) {
  const { plan, links, folder } = preview;
  const isBlocked = plan.conflicts.length > 0;
  const destination = folder ? `${vaultName} / ${folder}` : vaultName;

  return (
    <Dialog title={title} onClose={onClose} className={className}>
      <div className="flex flex-col gap-2 text-sm text-foreground text-center">
        {isBlocked ? (
          plan.conflicts.map((conflict) => <p key={conflict}>{conflict}.</p>)
        ) : (
          <>
            <p>
              Move {plural(plan.notes.length, 'note')}
              {plan.otherFileCount > 0 && ` and ${plural(plan.otherFileCount, 'other file')}`} to{' '}
              {destination}.
            </p>
            {links.incoming + links.outgoing > 0 && (
              <p>
                {plural(links.incoming, 'incoming link')} and {plural(links.outgoing, 'outgoing link')}{' '}
                will stop resolving.
              </p>
            )}
          </>
        )}
      </div>
      <div className="flex gap-3 pt-2">
        <Button intent="secondary" size="lg" className="flex-1" onClick={onClose}>
          {isBlocked ? 'Close' : 'Cancel'}
        </Button>
        {!isBlocked && (
          <Button size="lg" className="flex-1" disabled={isMoving} onClick={onConfirm}>
            Move
          </Button>
        )}
      </div>
    </Dialog>
  );
}
