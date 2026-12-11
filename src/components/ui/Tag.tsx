'use client';

import type { ReactNode } from 'react';

export interface TagProps {
  variant?: 'electric' | 'solid' | 'muted' | 'weekend' | 'danger';
  children: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<TagProps['variant']>, string> = {
  electric:
    'border border-[var(--line-strong)] bg-[var(--glow-soft)] text-[var(--electric-text)]',
  solid:
    'border border-[var(--electric-fill)] bg-[var(--electric-fill)] text-[var(--on-electric)]',
  muted:
    'border border-[var(--line)] bg-[var(--raised)] text-[var(--text-2)]',
  weekend:
    'border border-[var(--weekend)]/45 bg-[var(--weekend)]/10 text-[var(--weekend)]',
  danger:
    'border border-[var(--danger)]/50 bg-[var(--danger-soft)] text-[var(--danger)]',
};

/**
 * Sharp uppercase metadata badge / tier chip with minimum 12px font size.
 */
export default function Tag({
  variant = 'electric',
  children,
  className = '',
}: TagProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-none px-2.5 py-1',
        'font-display text-xs font-semibold uppercase tracking-[0.12em] leading-none whitespace-nowrap',
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  );
}
