'use client';

import { useId } from 'react';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/**
 * Sharp 0-radius accessible switch with >=44px clickable target height.
 */
export default function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  className = '',
}: ToggleProps) {
  const autoId = useId();
  const toggleId = id ?? autoId;

  const switchButton = (
    <button
      id={toggleId}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-[26px] w-[48px] shrink-0 items-center rounded-none border transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed before:content-[''] before:absolute before:-inset-y-2.5 before:-inset-x-1"
      style={{
        background: checked ? 'var(--electric-fill)' : 'var(--raised)',
        borderColor: checked ? 'var(--electric)' : 'var(--line-strong)',
        boxShadow: checked ? '0 0 12px var(--glow-soft)' : 'none',
      }}
    >
      <span
        aria-hidden="true"
        className="inline-block h-[18px] w-[18px] rounded-none transition-transform duration-150"
        style={{
          background: checked ? 'var(--on-electric)' : 'var(--muted)',
          transform: checked ? 'translateX(25px)' : 'translateX(3px)',
        }}
      />
    </button>
  );

  if (!label && !description) {
    return switchButton;
  }

  return (
    <div
      className={`flex items-center justify-between gap-4 min-h-[44px] ${className}`}
    >
      <label
        htmlFor={toggleId}
        className="flex-1 cursor-pointer select-none"
      >
        {label && (
          <span className="block text-sm font-semibold text-[var(--text)]">
            {label}
          </span>
        )}
        {description && (
          <span className="block text-xs text-[var(--text-2)] mt-0.5">
            {description}
          </span>
        )}
      </label>
      {switchButton}
    </div>
  );
}
