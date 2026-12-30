import { cn } from '../../lib/cn';
import { ChevronDownIcon } from '../icons/ChevronDownIcon';
import { Menu } from '../ui/Menu';
import type { MenuAction } from '../ui/MenuItem';

interface FolderRowProps {
  name: string;
  isExpanded: boolean;
  isSelected: boolean;
  menu: MenuAction[];
  onClick: () => void;
  className?: string;
}

export function FolderRow({ name, isExpanded, isSelected, menu, onClick, className }: FolderRowProps) {
  return (
    <div className={cn('group relative', className)}>
      <button
        type="button"
        onClick={onClick}
        aria-expanded={isExpanded}
        className={cn(
          'flex w-full items-center gap-1.5 px-4 py-1.5 pr-8 text-left text-sm font-medium',
          'transition-colors duration-150 text-heading hover:bg-muted',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-inset',
          isSelected && 'bg-muted',
        )}
      >
        <ChevronDownIcon className={cn(!isExpanded && '-rotate-90')} />
        <span className="truncate">{name}</span>
      </button>
      <Menu label={`Actions for folder "${name}"`} items={menu} className="absolute right-1 top-1" />
    </div>
  );
}
