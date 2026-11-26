'use client';

import type { ReactNode } from 'react';
import HudPanel from './HudPanel';
import IconSquare from './IconSquare';

export interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  caption?: string;
  icon?: ReactNode;
  highlight?: boolean;
  className?: string;
}

/**
 * Clean KPI stat panel without sparklines or decorative clutter.
 */
export default function StatCard({
  label,
  value,
  unit,
  caption,
  icon,
  highlight = false,
  className = '',
}: StatCardProps) {
  return (
    <HudPanel className={`p-4 sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)] leading-snug">
          {label}
        </span>
        {icon && <IconSquare size="sm">{icon}</IconSquare>}
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span
          className="font-display text-[28px] sm:text-[32px] font-bold tabular-nums leading-none"
          style={{ color: highlight ? 'var(--electric-text)' : 'var(--text)' }}
        >
          {value}
        </span>
        {unit && (
          <span className="text-sm font-medium text-[var(--text-2)]">{unit}</span>
        )}
      </div>

      {caption && (
        <p className="mt-2.5 text-xs text-[var(--text-2)] leading-snug">
          {caption}
        </p>
      )}
    </HudPanel>
  );
}
