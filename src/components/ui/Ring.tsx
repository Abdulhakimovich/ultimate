'use client';

import type { ReactNode } from 'react';
import { useId } from 'react';

export interface RingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  segments?: number;
  orbital?: boolean;
  label?: string;
  centerLabel?: string;
  centerNode?: ReactNode;
  animated?: boolean;
  className?: string;
}

/**
 * Segmented electric-blue SVG ring with 3-degree gaps, butt ends,
 * optional outer orbital ring, and hot-core (--core) leading edge accent.
 */
export default function Ring({
  percentage,
  size = 200,
  strokeWidth,
  segments,
  orbital = false,
  label,
  centerLabel,
  centerNode,
  animated = true,
  className = '',
}: RingProps) {
  const maskId = useId();
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));

  const resolvedStroke =
    strokeWidth ?? (size >= 180 ? 14 : size >= 110 ? 11 : size >= 52 ? 6 : 5);
  const segCount = segments ?? (size >= 110 ? 24 : 12);

  const center = size / 2;
  const outerPad = orbital ? 9 : 2;
  const radius = Math.max(8, center - resolvedStroke / 2 - outerPad);
  const circumference = 2 * Math.PI * radius;

  // Mask geometry: segment pitch minus 3deg gap
  const segPitch = circumference / segCount;
  const gapLen = (3 / 360) * circumference;
  const dashLen = Math.max(1, segPitch - gapLen);

  const filledOffset = circumference * (1 - clamped / 100);

  // Compute hot-core leading edge position along circumference (starts at top because SVG group is rotated -90deg)
  const angleRad = ((clamped / 100) * 360 - 90) * (Math.PI / 180);
  const tipX = center + radius * Math.cos(angleRad);
  const tipY = center + radius * Math.sin(angleRad);

  const valueTextSize =
    size >= 180
      ? 'text-[42px]'
      : size >= 110
        ? 'text-[28px]'
        : size >= 52
          ? 'text-xs'
          : 'text-xs';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${clamped}%`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
      >
        <defs>
          <mask id={maskId}>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={resolvedStroke + 2}
              strokeDasharray={`${dashLen} ${gapLen}`}
              strokeLinecap="butt"
              transform={`rotate(-90 ${center} ${center})`}
            />
          </mask>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--electric)" />
            <stop offset="65%" stopColor="var(--electric-fill)" />
            <stop offset="100%" stopColor="var(--electric-deep)" />
          </linearGradient>
        </defs>

        {orbital && (
          <circle
            cx={center}
            cy={center}
            r={center - 2}
            fill="none"
            stroke="var(--line)"
            strokeWidth={1}
            strokeDasharray="3 5"
          />
        )}

        {/* Inactive segmented track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--ring-off)"
          strokeWidth={resolvedStroke}
          strokeLinecap="butt"
          mask={`url(#${maskId})`}
        />

        {/* Active segmented fill */}
        {clamped > 0 && (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={resolvedStroke}
            strokeDasharray={circumference}
            strokeDashoffset={filledOffset}
            strokeLinecap="butt"
            mask={`url(#${maskId})`}
            transform={`rotate(-90 ${center} ${center})`}
            style={{
              transition: animated ? 'stroke-dashoffset 400ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
              filter: 'drop-shadow(0 0 10px var(--glow))',
            }}
          />
        )}

        {/* Hot-core leading edge indicator */}
        {clamped > 0 && clamped < 100 && size >= 52 && (
          <circle
            cx={tipX}
            cy={tipY}
            r={size >= 110 ? 4 : 2.5}
            fill="var(--ring-tip)"
            style={{
              filter: 'drop-shadow(0 0 6px var(--ring-tip))',
              transition: animated ? 'all 400ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
            }}
          />
        )}
      </svg>

      {/* Center percentage & label */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`font-display font-bold tabular-nums leading-none ${valueTextSize}`}
          style={{
            color: clamped === 100 && size >= 110 ? 'var(--ring-complete)' : 'var(--text)',
          }}
        >
          {centerNode ?? centerLabel ?? `${clamped}%`}
        </span>
        {label && size >= 100 && (
          <span className="mt-1.5 font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
