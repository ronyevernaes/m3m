import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { ChevronDownIcon } from '../icons/ChevronDownIcon';
import { Menu } from '../ui/Menu';
import type { MenuAction } from '../ui/MenuItem';

interface FolderRowProps extends HTMLAttributes<HTMLDivElement> {
  name: string;
  isExpanded: boolean;
  isSelected: boolean;
  isDropTarget: boolean;
  menu: MenuAction[];
  onClick: () => void;
}

export function FolderRow({ name, isExpanded, isSelected, isDropTarget, menu, onClick, className, ...props }: FolderRowProps) {
  return (
    <div className={cn('group relative', className)} {...props}>
      <button
        type="button"
        onClick={onClick}
        aria-expanded={isExpanded}
        className={cn(
          'flex w-full items-center gap-1.5 px-4 py-1.5 pr-8 text-left text-sm font-medium',
          'transition-colors duration-150 text-heading hover:bg-muted',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-inset',
          isSelected && 'bg-muted',
          isDropTarget && 'bg-accent-subtle text-accent',
        )}
      >
        <ChevronDownIcon className={cn(!isExpanded && '-rotate-90')} />
        <span className="truncate">{name}</span>
      </button>
      <Menu label={`Actions for folder "${name}"`} items={menu} className="absolute right-1 top-1" />
    </div>
  );
}
