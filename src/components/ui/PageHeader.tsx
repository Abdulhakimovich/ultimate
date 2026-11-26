'use client';

import type { ReactNode } from 'react';
import HudPanel from './HudPanel';
import IconSquare from './IconSquare';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/**
 * Sharp HUD page header strip used on secondary dashboard views.
 */
export default function PageHeader({
  title,
  subtitle,
  icon,
  badge,
  children,
  className = '',
}: PageHeaderProps) {
  return (
    <HudPanel
      className={`p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-start sm:items-center gap-3.5">
        {icon && <IconSquare size="md">{icon}</IconSquare>}
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display font-bold text-xl sm:text-2xl tracking-[-0.015em] text-[var(--text)]">
              {title}
            </h1>
            {badge && <div>{badge}</div>}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {children && (
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {children}
        </div>
      )}
    </HudPanel>
  );
}
