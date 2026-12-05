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

// Dimensions matching the 1427 x 300 (~4.757:1) trimmed dark/light logo assets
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

/**
 * Brand ULTimate upward-arrow logo using theme-matched trimmed PNGs with zero hydration flash.
 */
export default function Logo({
  size = 'sm',
  variant = 'auto',
  className = '',
  showGlow = true,
  priority = false,
}: LogoProps) {
  const dimensions = SIZE_MAP[size] ?? SIZE_MAP.sm;
  const baseDisplay = /\b(hidden|block|flex|inline-block|grid)\b/.test(className)
    ? ''
    : 'inline-flex';

  if (variant === 'badge') {
    return (
      <span
        className={`relative ${baseDisplay} shrink-0 items-center px-3 py-1 bg-[var(--panel)] border border-[var(--line-strong)] ${className}`}
        style={showGlow ? { filter: 'drop-shadow(0 0 12px var(--glow-soft))' } : undefined}
      >
        <Image
          src="/ultimate-logo-dark-trimmed.png"
          alt="ULTimate"
          width={dimensions.width}
          height={dimensions.height}
          priority={priority}
          className="h-auto w-auto object-contain"
          style={{ width: dimensions.width, height: dimensions.height }}
        />
      </span>
    );
  }

  if (variant === 'original' || variant === 'dark' || variant === 'light') {
    const src =
      variant === 'original'
        ? '/ultimate-logo.jpg'
        : variant === 'light'
          ? '/ultimate-logo-light-trimmed.png'
          : '/ultimate-logo-dark-trimmed.png';

    return (
      <span
        className={`${baseDisplay} shrink-0 items-center select-none transition-transform duration-150 group-hover:scale-[1.02] ${className}`}
        style={{
          height: dimensions.height,
          ...(showGlow ? { filter: 'drop-shadow(0 0 12px var(--glow-soft))' } : {}),
        }}
      >
        <Image
          src={src}
          alt="ULTimate"
          width={dimensions.width}
          height={dimensions.height}
          priority={priority}
          className="h-full w-auto object-contain"
        />
      </span>
    );
  }

  // variant === 'auto': render both and switch via [data-theme] CSS rules to avoid SSR theme flash
  return (
    <span
      className={`${baseDisplay} shrink-0 items-center select-none transition-transform duration-150 group-hover:scale-[1.02] ${className}`}
      style={{
        height: dimensions.height,
        ...(showGlow ? { filter: 'drop-shadow(0 0 12px var(--glow-soft))' } : {}),
      }}
    >
      <Image
        src="/ultimate-logo-dark-trimmed.png"
        alt="ULTimate"
        width={dimensions.width}
        height={dimensions.height}
        priority={priority}
        className="hidden [[data-theme=dark]_&]:block h-full w-auto object-contain"
      />
      <Image
        src="/ultimate-logo-light-trimmed.png"
        alt="ULTimate"
        width={dimensions.width}
        height={dimensions.height}
        priority={priority}
        className="block [[data-theme=dark]_&]:hidden h-full w-auto object-contain"
      />
    </span>
  );
}
