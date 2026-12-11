'use client';

import type { ReactNode } from 'react';

export interface IconSquareProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  active?: boolean;
  chamfer?: boolean;
  children: ReactNode;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<IconSquareProps['size']>, string> = {
  xs: 'w-7 h-7',
  sm: 'w-8 h-8',
  md: 'w-[38px] h-[38px]',
  lg: 'w-11 h-11',
  xl: 'w-13 h-13',
};

/**
 * Sharp bordered electric-tint icon container (supports chamfered active mode for step badges).
 */
export default function IconSquare({
  size = 'md',
  active = false,
  chamfer = false,
  children,
  className = '',
}: IconSquareProps) {
  const baseClass = active
    ? 'bg-[var(--electric-fill)] border border-[var(--electric)] text-[var(--on-electric)]'
    : 'bg-[var(--glow-soft)] border border-[var(--line-strong)] text-[var(--electric-text)]';

  const node = (
    <span
      className={[
        'inline-flex shrink-0 items-center justify-center rounded-none',
        SIZE_CLASSES[size],
        chamfer ? 'clip-chamfer-logo border-0' : '',
        baseClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        active
          ? {
              background: 'linear-gradient(135deg, var(--electric) 0%, var(--electric-fill) 60%, var(--electric-deep) 100%)',
            }
          : undefined
      }
    >
      {children}
    </span>
  );

  if (active) {
    return <span className="inline-flex shrink-0 glow-electric">{node}</span>;
  }
  return node;
}
