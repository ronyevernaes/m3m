import { useEffect, useRef, type ReactNode } from 'react';
import { useUiStore, type PanelSide } from '../../store/ui';
import { useHoverPeek } from '../../hooks/useHoverPeek';
import { useDismissPanel } from '../../hooks/useDismissPanel';
import { cn } from '../../lib/cn';
import { EdgeStrip } from './EdgeStrip';
import { ResizeHandle } from './ResizeHandle';

interface SidePanelProps {
  side: PanelSide;
  label: string;
  width: number;
  onResize: (width: number) => void;
  children: ReactNode;
  className?: string;
}

/**
 * Places a panel in the layout when pinned, or floats it over the editor when not.
 * The children keep their place in the tree in both modes, so their state survives.
 */
export function SidePanel({ side, label, width, onResize, children, className }: SidePanelProps) {
  const pinned = useUiStore((s) => s.pinnedPanels[side]);
  const open = useUiStore((s) => s.openPanel?.side === side);
  const revealPanel = useUiStore((s) => s.revealPanel);
  const closePanel = useUiStore((s) => s.closePanel);
  const ref = useRef<HTMLDivElement>(null);
  const hoverHandlers = useHoverPeek(side);
  useDismissPanel(side, open, ref);

  useEffect(() => () => closePanel(side), [side, closePanel]);

  return (
    <div
      ref={ref}
      className={cn('flex flex-shrink-0', !pinned && 'relative', className)}
      {...(!pinned && hoverHandlers)}
    >
      {!pinned && <EdgeStrip label={`Show ${label}`} onClick={() => revealPanel(side)} />}
      <div
        data-testid={`${side}-panel`}
        onPointerDownCapture={() => revealPanel(side)}
        className={cn(
          'flex min-h-0',
          side === 'right' && 'flex-row-reverse',
          !pinned && 'absolute inset-y-0 z-30 bg-background shadow-lg duration-150',
          !pinned && (side === 'left' ? 'left-0' : 'right-0'),
          !pinned && open && 'visible translate-x-0 transition-[translate]',
          !pinned && !open && 'invisible transition-[translate,visibility]',
          !pinned && !open && (side === 'left' ? '-translate-x-full' : 'translate-x-full'),
        )}
      >
        {children}
        <ResizeHandle side={side} initialWidth={width} onResize={onResize} />
      </div>
    </div>
  );
}
