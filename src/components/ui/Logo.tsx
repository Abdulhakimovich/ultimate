'use client';

import Image from 'next/image';

export interface LogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'auto' | 'dark' | 'light' | 'original' | 'badge';
  className?: string;
  showGlow?: boolean;
  showWordmark?: boolean;
  priority?: boolean;
}

// Natural aspect ratio of public/ultimate-logo.png (1011 x 281)
const SIZE_MAP: Record<
  NonNullable<LogoProps['size']>,
  { width: number; height: number }
> = {
  xs: { width: 101, height: 28 },
  sm: { width: 130, height: 36 },
  md: { width: 173, height: 48 },
  lg: { width: 201, height: 56 },
  xl: { width: 259, height: 72 },
};

/**
 * Brand ULTimate upward-arrow logo rendered from public/ultimate-logo.png.
 */
export default function Logo({
  size = 'sm',
  className = '',
  showGlow = true,
  priority = false,
}: LogoProps) {
  const dimensions = SIZE_MAP[size] ?? SIZE_MAP.sm;

  return (
    <span
      className={`inline-flex shrink-0 items-center select-none transition-transform duration-150 group-hover:scale-[1.02] ${className}`}
      style={{
        height: dimensions.height,
        ...(showGlow ? { filter: 'drop-shadow(0 0 12px var(--glow-soft))' } : {}),
      }}
    >
      <Image
        src="/ultimate-logo.png"
        alt="ULTimate"
        width={dimensions.width}
        height={dimensions.height}
        priority={priority}
        className="h-full w-auto object-contain"
      />
    </span>
  );
}
