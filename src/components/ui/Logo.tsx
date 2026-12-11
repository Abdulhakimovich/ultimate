'use client';

import { useId } from 'react';

export interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'mark' | 'badge';
  className?: string;
  showGlow?: boolean;
  /** Kept for compatibility with earlier call sites; inline SVG has zero image load delay. */
  priority?: boolean;
}

const SIZE_MAP: Record<
  NonNullable<LogoProps['size']>,
  { width: number; height: number }
> = {
  xs: { width: 105, height: 22 },
  sm: { width: 143, height: 30 },
  md: { width: 181, height: 38 },
  lg: { width: 247, height: 52 },
  xl: { width: 333, height: 70 },
};

const MARK_SIZE_MAP: Record<NonNullable<LogoProps['size']>, number> = {
  xs: 26,
  sm: 32,
  md: 38,
  lg: 52,
  xl: 70,
};

/**
 * Shared rising-arrow mark SVG paths inside a 64x64 coordinate box.
 * Uses crisp mitred joins and square geometry matching the HUD system.
 */
function MarkVector({
  sizePx,
  gradId,
  titleId,
  showGlow,
  className = '',
}: {
  sizePx: number;
  gradId: string;
  titleId: string;
  showGlow: boolean;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={sizePx}
      height={sizePx}
      role="img"
      aria-labelledby={titleId}
      className={`block shrink-0 ${className}`}
      style={showGlow ? { filter: 'drop-shadow(0 0 8px var(--glow-soft))' } : undefined}
    >
      <title id={titleId}>ULTimate</title>
      <defs>
        <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1="8" y1="54" x2="56" y2="10">
          <stop offset="0" stopColor="var(--logo-swoosh-a)" />
          <stop offset="0.55" stopColor="var(--logo-swoosh-b)" />
          <stop offset="1" stopColor="var(--logo-swoosh-tip)" />
        </linearGradient>
      </defs>
      {/* Chamfered obsidian emblem frame */}
      <polygon
        points="1,1 54,1 63,10 63,63 10,63 1,54"
        fill="var(--logo-mark-bg)"
        stroke="var(--electric)"
        strokeWidth="2"
        strokeLinejoin="miter"
      />
      {/* Top-left electric tick accent */}
      <rect x="0" y="0" width="16" height="3" fill="var(--logo-swoosh-tip)" />
      {/* Geometric rising momentum swoosh + faceted arrowhead */}
      <path
        d="M11 49 L29 41 L43 27 L36 22 L54 13 L48 33 L45 29 L31 45 L11 52 Z"
        fill={`url(#${gradId})`}
        stroke="var(--logo-ult-edge)"
        strokeWidth="1"
        strokeLinejoin="miter"
      />
      {/* Sharp trailing motion stripe */}
      <polygon
        points="13,38 27,31 35,23 28,33 13,41"
        fill="var(--logo-swoosh-tip)"
        opacity="0.72"
      />
    </svg>
  );
}

/**
 * Pure vector ULTimate brand logo:
 * - "full": outlined Space-Grotesk-style "ULTimate" wordmark + sharp rising arrow swoosh
 * - "mark": standalone rising arrow inside a chamfered electric square (phone header & favicons)
 * - "badge": full wordmark inside a sharp 1px HUD badge frame
 * Zero PNG assets, zero hard-coded hex values, zero theme-switch flash.
 */
export default function Logo({
  size = 'sm',
  variant = 'full',
  className = '',
  showGlow = true,
}: LogoProps) {
  const uid = useId();
  const dimensions = SIZE_MAP[size] ?? SIZE_MAP.sm;
  const markSize = MARK_SIZE_MAP[size] ?? MARK_SIZE_MAP.sm;
  const baseDisplay = /\b(hidden|block|flex|inline-block|inline-flex|grid)\b/.test(className)
    ? ''
    : 'inline-flex';

  const titleId = `${uid}-logo-title`;
  const swooshGradId = `${uid}-swoosh`;

  if (variant === 'mark') {
    return (
      <span
        className={`${baseDisplay} shrink-0 items-center select-none transition-transform duration-150 group-hover:scale-[1.03] ${className}`}
      >
        <MarkVector
          sizePx={markSize}
          gradId={swooshGradId}
          titleId={titleId}
          showGlow={showGlow}
        />
      </span>
    );
  }

  const wordmarkSvg = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="40 135 2140 450"
      width={dimensions.width}
      height={dimensions.height}
      role="img"
      aria-labelledby={titleId}
      className="block h-full w-auto select-none"
    >
      <title id={titleId}>ULTimate</title>
      <defs>
        <linearGradient
          id={swooshGradId}
          gradientUnits="userSpaceOnUse"
          x1="60"
          y1="560"
          x2="2107"
          y2="153"
        >
          <stop offset="0" stopColor="var(--logo-swoosh-a)" />
          <stop offset="0.52" stopColor="var(--logo-swoosh-b)" />
          <stop offset="1" stopColor="var(--logo-swoosh-tip)" />
        </linearGradient>
      </defs>

      {/* Sharp horizontal motion rays + rising arrow swoosh (mitred joins, square caps) */}
      <g strokeLinejoin="miter" strokeLinecap="square">
        <path
          d="M1520,505 L1749,503.5 L1880,424 L2006,342 L1883,430 L1753,508.5 L1560,507.5 Z"
          fill={`url(#${swooshGradId})`}
        />
        <path
          d="M540,489 L905,477 L882,487.5 Z"
          fill={`url(#${swooshGradId})`}
        />
        <path
          d="M430,172 L840,168 L1245,171.5 L840,175.5 Z"
          fill={`url(#${swooshGradId})`}
        />
        <path
          d="M1740,229.5 L1990,227.5 L2165,229.5 L1990,231.5 Z"
          fill={`url(#${swooshGradId})`}
        />
        <path
          d="M265,484.5 L400,482.5 L475,484.5 L400,486.5 Z"
          fill={`url(#${swooshGradId})`}
        />
        <path
          d="M60,568 C190,533 300,505 450,479 C620,441 780,420 960,420 C1050,420 1120,423 1180,429 C1230,440 1310,456 1430,457 C1570,457 1685,420 1792,364 C1865,325 1925,291 1971,258 L1837,271 L2107,153 L2032,370 L2008,298 C1930,368 1845,420 1750,456 C1665,489 1585,503 1490,503 C1380,503 1260,481 1150,468 C1050,456 960,449 860,449 C700,449 560,466 450,486 C330,510 200,543 60,568 Z"
          fill={`url(#${swooshGradId})`}
          stroke="var(--logo-ult-edge)"
          strokeWidth="2"
          strokeLinejoin="miter"
        />
        <path
          d="M1100,422 C1220,425 1320,429 1400,429 C1470,429 1525,428 1574,424 C1535,436 1500,440 1440,440 C1340,440 1230,431 1100,422 Z"
          fill={`url(#${swooshGradId})`}
        />
      </g>

      {/* "ULT" in electric blue with subtle dark-mode glow */}
      <g
        fill="var(--logo-ult)"
        stroke="var(--logo-ult-edge)"
        strokeWidth="3"
        strokeLinejoin="miter"
        style={showGlow ? { filter: 'var(--logo-glow)' } : undefined}
      >
        <path d="M231,190 H307 L249,336 L252,345 H352 L361,336 L419,190 H500 L434,353 L361,413 H188 L150,371 Z" />
        <path d="M523,190 H597 L536,344 H678 L649,413 H433 Z" />
        <path d="M672,190 H950 L889,247 H822 L758,402 L676,413 L743,248 H634 Z" />
        <path d="M983,200 H1041 L1004,238 H950 Z" />
      </g>

      {/* "imate" in crisp theme-aware ink (deep navy on light, white on dark) */}
      <g
        fill="var(--logo-imate)"
        fillRule="evenodd"
        stroke="var(--logo-imate)"
        strokeWidth="2"
        strokeLinejoin="miter"
      >
        <path d="M943,252 H996 L940,388 H887 Z" />
        <path d="M1031,247 H1238 L1253,273 L1207,388 H1159 L1202,281 H1152 L1111,388 H1063 L1105,281 H1056 L1012,388 H964 L1018,259 Z" />
        <path d="M1300,247 H1440 L1456,275 L1410,388 H1254 L1239,361 L1252,330 L1296,299 H1397 L1404,279 H1286 Z M1310,329.5 H1385 L1374,355 H1292 L1297,337 Z" />
        <path d="M1520,210 H1567 L1551,247 H1617 L1586,280 H1539 L1510,354 H1570 L1557,388 H1473 L1458,365 L1491,280 H1464 L1475,247 H1503 Z" />
        <path d="M1666,247 H1763 L1788,279 L1766,332 H1639 L1634,354 H1756 L1711,388 H1603 L1582,359 L1611,283 L1650,252 Z M1676,279 H1739 L1732,303 H1650 L1657,290 Z" />
      </g>
    </svg>
  );

  if (variant === 'badge') {
    return (
      <span
        className={`relative ${baseDisplay} shrink-0 items-center px-3 py-1 bg-[var(--panel)] border border-[var(--line-strong)] ${className}`}
        style={{
          height: dimensions.height + 10,
          ...(showGlow ? { filter: 'drop-shadow(0 0 12px var(--glow-soft))' } : {}),
        }}
      >
        {wordmarkSvg}
      </span>
    );
  }

  return (
    <span
      className={`${baseDisplay} shrink-0 items-center select-none transition-transform duration-150 group-hover:scale-[1.02] ${className}`}
      style={{
        width: dimensions.width,
        height: dimensions.height,
      }}
    >
      {wordmarkSvg}
    </span>
  );
}
