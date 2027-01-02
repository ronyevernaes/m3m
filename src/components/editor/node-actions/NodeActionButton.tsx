import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Button } from '../../ui/Button';
import { cn } from '../../../lib/cn';

interface NodeActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
}

export function NodeActionButton({ label, children, className, ...props }: NodeActionButtonProps) {
  return (
    <Button
      type="button"
      intent="ghost"
      size="sm"
      aria-label={label}
      title={label}
      className={cn('size-6 p-0', className)}
      {...props}
    >
      {children}
    </Button>
  );
}
