interface GripIconProps {
  className?: string;
}

export function GripIcon({ className }: GripIconProps) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true" className={className}>
      {[2, 6, 10].flatMap((y) => [4, 8].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" />))}
    </svg>
  );
}
