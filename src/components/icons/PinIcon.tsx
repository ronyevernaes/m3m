import { cn } from '../../lib/cn';

interface PinIconProps {
  className?: string;
}

export function PinIcon({ className }: PinIconProps) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('flex-shrink-0', className)}
      aria-hidden="true"
    >
      <path d="M5 1.5h4l-.5 4 2 2.5h-7l2-2.5z" />
      <line x1="7" y1="8" x2="7" y2="12.5" />
    </svg>
  );
}
