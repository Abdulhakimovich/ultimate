'use client';

interface ProgressBarProps {
  value: number;
  height?: number;
  /** Accepted for backwards compatibility; all bars use unified electric blue. */
  color?: 'electric' | 'green' | 'purple' | 'gold';
  className?: string;
  showLabel?: boolean;
}

/**
 * Sharp 0-radius electric-blue progress bar.
 */
export default function ProgressBar({
  value,
  height = 6,
  className = '',
  showLabel = false,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={className}>
      {showLabel && (
        <div className="flex justify-between text-xs mb-1 text-[var(--muted)]">
          <span>0%</span>
          <span className="font-display font-bold tabular-nums text-[var(--electric-text)]">
            {clamped}%
          </span>
          <span>100%</span>
        </div>
      )}
      <div
        className="rounded-none overflow-hidden bg-[var(--off)] border border-[var(--line)]"
        style={{ height }}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="rounded-none transition-[width] duration-300 ease-out"
          style={{
            height: '100%',
            width: `${clamped}%`,
            background: 'linear-gradient(90deg, var(--electric-deep), var(--electric-fill), var(--electric))',
            boxShadow: clamped > 0 ? '0 0 8px var(--glow-soft)' : 'none',
          }}
        />
      </div>
    </div>
  );
}
