'use client';

import { CheckSquare, CalendarCheck2, BarChart3 } from 'lucide-react';
import EmptyState from './EmptyState';

interface EmptyStateIllustrationProps {
  variant: 'tracker' | 'planner' | 'analytics';
  title: string;
  description?: string;
  actionLabel: string;
  onAction?: () => void;
  actionHref?: string;
}

/**
 * Compatibility wrapper around the sharp HUD EmptyState component.
 */
export default function EmptyStateIllustration({
  variant,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
}: EmptyStateIllustrationProps) {
  const icon =
    variant === 'tracker' ? (
      <CheckSquare size={22} />
    ) : variant === 'planner' ? (
      <CalendarCheck2 size={22} />
    ) : (
      <BarChart3 size={22} />
    );

  return (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      actionLabel={actionLabel}
      onAction={onAction}
      actionHref={actionHref}
    />
  );
}
