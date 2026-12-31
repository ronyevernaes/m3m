import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/cn';
import { DotsIcon } from '../icons/DotsIcon';
import { MenuItem, type MenuAction } from './MenuItem';

interface MenuProps {
  label: string;
  items: MenuAction[];
  className?: string;
}

/** A "⋯" button that opens a short list of actions. */
export function Menu({ label, items, className }: MenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className={cn(isOpen && 'z-20', className)}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className={cn(
          'rounded p-1 text-neutral-400 hover:text-heading hover:bg-muted',
          'transition-opacity duration-150 opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
          isOpen && 'opacity-100',
        )}
      >
        <DotsIcon />
      </button>
      {isOpen && (
        <ul role="menu" className="absolute right-0 top-full w-40 rounded-lg border border-border bg-background py-1 shadow-lg">
          {items.map((item) => (
            <MenuItem key={item.label} item={item} onClose={() => setIsOpen(false)} />
          ))}
        </ul>
      )}
    </div>
  );
}
