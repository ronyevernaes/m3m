import { useUiStore, type PanelSide } from '../../store/ui';
import { cn } from '../../lib/cn';
import { PinIcon } from '../icons/PinIcon';

const SHORTCUTS: Record<PanelSide, string> = { left: '⌘\\', right: '⌘⇧\\' };

interface PinButtonProps {
  side: PanelSide;
  className?: string;
}

export function PinButton({ side, className }: PinButtonProps) {
  const pinned = useUiStore((s) => s.pinnedPanels[side]);
  const setPanelPinned = useUiStore((s) => s.setPanelPinned);
  const label = pinned ? 'Unpin panel' : 'Pin panel';

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pinned}
      title={pinned ? `${label} (${SHORTCUTS[side]})` : label}
      onClick={() => setPanelPinned(side, !pinned)}
      className={cn(
        'flex-shrink-0 rounded-md p-1.5 transition-colors hover:text-heading hover:bg-muted',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
        pinned ? 'text-brand-500' : 'text-foreground',
        className,
      )}
    >
      <PinIcon />
    </button>
  );
}
