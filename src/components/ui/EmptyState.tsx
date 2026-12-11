'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Plus, ArrowRight, Sparkles } from 'lucide-react';
import HudPanel from './HudPanel';
import IconSquare from './IconSquare';
import Button from './Button';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  className?: string;
}

/**
 * Shared sharp-edged empty state panel: icon square, concise copy, and one primary chamfered CTA.
 */
export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  secondaryLabel,
  secondaryHref,
  className = '',
}: EmptyStateProps) {
  return (
    <HudPanel className={`p-8 sm:p-10 text-center max-w-md mx-auto ${className}`}>
      <div className="flex flex-col items-center gap-4">
        <IconSquare size="xl">{icon ?? <Sparkles size={22} />}</IconSquare>

        <div className="space-y-1.5">
          <h3 className="font-display text-lg font-bold tracking-[-0.01em] text-[var(--text)]">
            {title}
          </h3>
          {description && (
            <p className="text-sm text-[var(--text-2)] leading-relaxed max-w-sm mx-auto">
              {description}
            </p>
          )}
        </div>

        {actionLabel && (actionHref || onAction) && (
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {actionHref ? (
              <Link
                href={actionHref}
                className="clip-chamfer-btn inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-[var(--electric-fill)] text-[var(--on-electric)] font-display text-xs font-bold uppercase tracking-[0.08em] hover:brightness-110 transition-all"
                style={{ filter: 'drop-shadow(0 0 12px var(--glow-soft))' }}
              >
                <span>{actionLabel}</span>
                <ArrowRight size={14} />
              </Link>
            ) : (
              <Button
                variant="primary"
                onClick={onAction}
                leftIcon={<Plus size={14} />}
              >
                {actionLabel}
              </Button>
            )}

            {secondaryLabel && secondaryHref && (
              <Link
                href={secondaryHref}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 border border-[var(--line-strong)] bg-[var(--raised)]/60 text-xs font-display font-semibold uppercase tracking-[0.06em] text-[var(--text-2)] hover:text-[var(--text)] hover:border-[var(--electric)] transition-colors"
              >
                {secondaryLabel}
              </Link>
            )}
          </div>
        )}
      </div>
    </HudPanel>
  );
}
