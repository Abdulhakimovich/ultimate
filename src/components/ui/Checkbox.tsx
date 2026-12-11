'use client';

export interface CheckboxProps {
  checked: boolean;
  onChange: () => void;
  size?: 'sm' | 'md';
  /** Accepted for backwards compatibility; completed state always uses electric fill. */
  color?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

/**
 * Sharp 0-radius unified electric-blue checkbox with >=40px touch target.
 */
export default function Checkbox({
  checked,
  onChange,
  size = 'md',
  ariaLabel,
  disabled = false,
}: CheckboxProps) {
  const dimensions = size === 'sm' ? 22 : 24;
  const checkSize = size === 'sm' ? 12 : 14;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onChange}
      className={[
        'print-keep relative flex-shrink-0 rounded-none transition-all duration-150 cursor-pointer flex items-center justify-center touch-manipulation',
        'before:content-[""] before:absolute before:-inset-2 before:min-w-[40px] before:min-h-[40px] before:pointer-events-auto',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? 'animate-cell-pop' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        width: dimensions,
        height: dimensions,
        border: `1.5px solid ${checked ? 'var(--electric-fill)' : 'var(--line-strong)'}`,
        background: checked ? 'var(--electric-fill)' : 'var(--off)',
        boxShadow: checked ? '0 0 10px var(--glow)' : 'none',
      }}
    >
      {checked && (
        <svg
          width={checkSize}
          height={checkSize}
          viewBox="0 0 12 9"
          fill="none"
          aria-hidden="true"
          className="animate-check-pop"
        >
          <path
            d="M1.5 4.5L4.5 7.5L10.5 1.5"
            stroke="var(--on-electric)"
            strokeWidth="2.2"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>
      )}
    </button>
  );
}
