import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

/** Modal that closes on Escape and on a backdrop click. Portalled so no ancestor can clip it. */
export function Dialog({ title, onClose, children, className }: DialogProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 bg-neutral-950/30 flex items-center justify-center z-50 print:hidden"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn('bg-background rounded-2xl p-8 w-96 shadow-lg flex flex-col gap-6', className)}
      >
        <h2 className="font-heading font-bold text-xl text-center text-heading">{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}
