'use client';

import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  containerClassName?: string;
}

/**
 * Accessible sharp-edged form input field with label, left/right slots, hint, and error copy.
 */
export default function Field({
  label,
  hint,
  error,
  leftSlot,
  rightSlot,
  id,
  containerClassName = '',
  className = '',
  ...inputProps
}: FieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]"
        >
          {label}
        </label>
      )}

      <div
        className={[
          'flex items-center min-h-[44px] rounded-none border bg-[var(--raised)] transition-colors',
          error
            ? 'border-[var(--danger)]'
            : 'border-[var(--line-strong)] focus-within:border-[var(--electric)]',
        ].join(' ')}
      >
        {leftSlot && (
          <span className="pl-3.5 text-[var(--muted)] flex items-center shrink-0">
            {leftSlot}
          </span>
        )}

        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={[
            'w-full min-h-[42px] bg-transparent px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)]',
            'focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...inputProps}
        />

        {rightSlot && (
          <span className="pr-2.5 flex items-center shrink-0">{rightSlot}</span>
        )}
      </div>

      {error && (
        <p id={errorId} className="text-xs font-medium text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={hintId} className="text-xs text-[var(--muted)]">
          {hint}
        </p>
      )}
    </div>
  );
}
