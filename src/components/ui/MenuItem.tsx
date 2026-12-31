import { cn } from '../../lib/cn';

export interface MenuAction {
  label: string;
  onSelect: () => void;
  isDanger?: boolean;
}

interface MenuItemProps {
  item: MenuAction;
  onClose: () => void;
  className?: string;
}

export function MenuItem({ item, onClose, className }: MenuItemProps) {
  return (
    <li role="none" className={cn(className)}>
      <button
        type="button"
        role="menuitem"
        onClick={() => { onClose(); item.onSelect(); }}
        className={cn(
          'w-full px-3 py-1.5 text-left text-sm font-normal hover:bg-muted',
          'focus-visible:outline-none focus-visible:bg-muted',
          item.isDanger ? 'text-error-500' : 'text-foreground',
        )}
      >
        {item.label}
      </button>
    </li>
  );
}
