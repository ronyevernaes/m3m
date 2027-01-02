import type { ReactNode } from 'react';
import { Button } from '../../ui/Button';
import { cn } from '../../../lib/cn';

interface NodeActionButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}

export function NodeActionButton({ label, onClick, children, className }: NodeActionButtonProps) {
  return (
    <Button
      type="button"
      intent="ghost"
      size="sm"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn('size-6 p-0', className)}
    >
      {children}
    </Button>
  );
}
