'use client';

import type { ReactNode } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Sharp 0-radius segmented toggle group used for mode switches, theme/language pickers, and filters.
 */
export default function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  fullWidth = false,
  ariaLabel,
  className = '',
}: SegmentedProps<T>) {
  const btnHeight =
    size === 'sm' ? 'min-h-[38px] sm:min-h-[34px] px-3 py-1.5' : 'min-h-[44px] px-4 py-2';

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={[
        'inline-flex items-stretch rounded-none border border-[var(--line-strong)] bg-[var(--raised)] p-1 gap-1',
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(option.value)}
            className={[
              'inline-flex items-center justify-center gap-1.5 rounded-none font-display text-xs font-semibold uppercase tracking-[0.08em] transition-all duration-150 cursor-pointer whitespace-nowrap',
              btnHeight,
              fullWidth ? 'flex-1' : '',
              isActive
                ? 'bg-[var(--electric-fill)] text-[var(--on-electric)] shadow-[0_0_12px_var(--glow-soft)]'
                : 'text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--panel)]/60',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {option.icon}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
