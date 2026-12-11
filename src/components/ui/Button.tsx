'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  chamfer?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs gap-1.5',
  md: 'min-h-[44px] px-5 py-2.5 text-xs gap-2',
  lg: 'min-h-[48px] px-6 py-3 text-sm gap-2',
};

/**
 * Primary (chamfered 12px electric fill), Ghost (1px bordered), and Danger action buttons.
 * Zero border-radius everywhere; ensures >=44px touch targets on phone viewports.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  chamfer,
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  disabled,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const resolvedVariant = variant === 'outline' ? 'ghost' : variant;
  const useChamfer = chamfer ?? resolvedVariant === 'primary';

  const variantClasses = {
    primary: [
      'bg-[var(--electric-fill)] text-[var(--on-electric)] font-display font-bold uppercase tracking-[0.08em]',
      'hover:brightness-110 active:scale-[0.98]',
      useChamfer ? 'clip-chamfer-btn' : 'border border-[var(--electric)]',
    ].join(' '),
    ghost: [
      'bg-[var(--raised)]/60 border border-[var(--line-strong)] text-[var(--text)]',
      'font-display font-semibold uppercase tracking-[0.06em]',
      'hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] active:scale-[0.98]',
    ].join(' '),
    danger: [
      'bg-[var(--danger-soft)] border border-[var(--danger)] text-[var(--danger)]',
      'font-display font-bold uppercase tracking-[0.06em]',
      'hover:bg-[var(--danger)] hover:text-[var(--on-electric)] active:scale-[0.98]',
    ].join(' '),
  }[resolvedVariant];

  const buttonNode = (
    <button
      type={type}
      disabled={isDisabled}
      className={[
        'inline-flex items-center justify-center rounded-none transition-all duration-150 cursor-pointer select-none',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        variantClasses,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {leftIcon}
      <span>{children}</span>
      {rightIcon}
    </button>
  );

  if (resolvedVariant === 'primary' && useChamfer && !isDisabled) {
    return (
      <span
        className={`inline-flex ${fullWidth ? 'w-full' : ''}`}
        style={{ filter: 'drop-shadow(0 0 12px var(--glow-soft))' }}
      >
        {buttonNode}
      </span>
    );
  }

  return buttonNode;
}
