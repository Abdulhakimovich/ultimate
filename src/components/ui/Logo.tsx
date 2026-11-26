'use client';

export interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'auto' | 'dark' | 'light' | 'original' | 'badge';
  className?: string;
  showGlow?: boolean;
  showWordmark?: boolean;
  priority?: boolean;
}

const SIZE_MAP: Record<
  NonNullable<LogoProps['size']>,
  { box: number; bolt: number; wordmark: string; gap: string; chamfer: string }
> = {
  xs: {
    box: 26,
    bolt: 15,
    wordmark: 'text-sm tracking-[0.18em]',
    gap: 'gap-2',
    chamfer: 'clip-chamfer-logo-sm',
  },
  sm: {
    box: 32,
    bolt: 18,
    wordmark: 'text-[17px] tracking-[0.2em]',
    gap: 'gap-2.5',
    chamfer: 'clip-chamfer-logo',
  },
  md: {
    box: 36,
    bolt: 20,
    wordmark: 'text-lg tracking-[0.2em]',
    gap: 'gap-3',
    chamfer: 'clip-chamfer-logo',
  },
  lg: {
    box: 42,
    bolt: 23,
    wordmark: 'text-xl tracking-[0.22em]',
    gap: 'gap-3',
    chamfer: 'clip-chamfer-logo',
  },
  xl: {
    box: 48,
    bolt: 26,
    wordmark: 'text-2xl tracking-[0.22em]',
    gap: 'gap-3.5',
    chamfer: 'clip-chamfer-logo',
  },
};

/**
 * Chamfered electric-blue lightning square + Space Grotesk ULTIMATE wordmark.
 */
export default function Logo({
  size = 'sm',
  className = '',
  showGlow = true,
  showWordmark = true,
}: LogoProps) {
  const spec = SIZE_MAP[size] ?? SIZE_MAP.sm;

  return (
    <span className={`inline-flex items-center select-none ${spec.gap} ${className}`}>
      <span
        className="inline-flex shrink-0"
        style={showGlow ? { filter: 'drop-shadow(0 0 12px var(--glow))' } : undefined}
      >
        <span
          className={`inline-flex items-center justify-center ${spec.chamfer}`}
          style={{
            width: spec.box,
            height: spec.box,
            background:
              'linear-gradient(135deg, var(--electric) 0%, var(--electric-fill) 58%, var(--electric-deep) 100%)',
          }}
        >
          <svg
            width={spec.bolt}
            height={spec.bolt}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M13.2 2L4.5 13.5H11.5L10.3 22L19.5 10.2H12.5L13.2 2Z"
              fill="#FFFFFF"
            />
          </svg>
        </span>
      </span>

      {showWordmark && (
        <span
          className={`font-display font-bold uppercase leading-none text-[var(--text)] ${spec.wordmark}`}
        >
          ULTIMATE
        </span>
      )}
    </span>
  );
}
