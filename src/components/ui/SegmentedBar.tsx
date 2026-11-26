'use client';

export interface SegmentedBarProps {
  /** Number of filled segments (takes precedence if provided). */
  filled?: number;
  /** Alternative 0..100 percentage input. */
  value?: number;
  /** Total skewed segments in bar (default 7). */
  segments?: number;
  size?: 'sm' | 'md';
  ariaLabel?: string;
  className?: string;
}

/**
 * Skewed electric status bar (-20deg skew) used for streaks, levels, and weekly task progress.
 */
export default function SegmentedBar({
  filled,
  value,
  segments = 7,
  size = 'md',
  ariaLabel,
  className = '',
}: SegmentedBarProps) {
  const activeCount =
    typeof filled === 'number'
      ? Math.max(0, Math.min(segments, Math.round(filled)))
      : typeof value === 'number'
        ? Math.max(0, Math.min(segments, Math.round((Math.max(0, Math.min(100, value)) / 100) * segments)))
        : 0;

  const dims = size === 'sm' ? 'h-2.5' : 'h-3.5';

  return (
    <div
      className={`flex items-center gap-1.5 ${className}`}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
    >
      {Array.from({ length: segments }).map((_, index) => {
        const isLit = index < activeCount;
        const isLeadingEdge = isLit && index === activeCount - 1;
        return (
          <span
            key={index}
            aria-hidden="true"
            className={`flex-1 ${dims} rounded-none transition-colors duration-200`}
            style={{
              transform: 'skewX(-20deg)',
              background: isLeadingEdge
                ? 'var(--electric)'
                : isLit
                  ? 'var(--electric-fill)'
                  : 'var(--off)',
              border: isLit ? '1px solid var(--electric)' : '1px solid var(--line)',
              boxShadow: isLit ? '0 0 8px var(--glow-soft)' : 'none',
            }}
          />
        );
      })}
    </div>
  );
}
