import { cn } from '../../lib/cn';

interface EdgeStripProps {
  label: string;
  onClick: () => void;
  className?: string;
}

/** The sliver of an unpinned panel left at the window edge. */
export function EdgeStrip({ label, onClick, className }: EdgeStripProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        'w-2 flex-shrink-0 bg-border cursor-pointer transition-colors hover:bg-brand-500/50',
        'focus-visible:outline-none focus-visible:bg-brand-500',
        className,
      )}
    />
  );
}
