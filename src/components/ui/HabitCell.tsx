'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { triggerFeedback } from '@/lib/feedback';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';

export interface HabitCellProps {
  checked: boolean;
  linkL?: boolean;
  linkR?: boolean;
  isToday?: boolean;
  isPast?: boolean;
  isFuture?: boolean;
  habitName: string;
  dateStr: string;
  /** Retained for signature compatibility; completed state always uses electric fill. */
  habitColor?: string;
  color?: string;
  onToggle: () => void;
  disabled?: boolean;
}

/**
 * Sharp 22px habit check cell (44px touch hit target) with unified electric-blue check
 * and 2px horizontal streak connectors. Never uses red for missed or future states.
 */
export default function HabitCell({
  checked,
  linkL = false,
  linkR = false,
  isToday = false,
  isPast = false,
  isFuture = false,
  habitName,
  dateStr,
  onToggle,
  disabled = false,
}: HabitCellProps) {
  const [popping, setPopping] = useState(false);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const stateLabel = checked
    ? tr.tracker.cellDone
    : isFuture
      ? tr.tracker.cellEmpty
      : isPast
        ? tr.tracker.cellMissed
        : tr.tracker.cellEmpty;

  const handleToggle = () => {
    if (disabled || isFuture) return;
    if (!checked) {
      setPopping(true);
      setTimeout(() => setPopping(false), 180);
    }
    triggerFeedback(!checked ? 'check' : 'uncheck');
    onToggle();
  };

  let boxStyle: React.CSSProperties;
  if (checked && isToday) {
    boxStyle = {
      background: 'var(--electric-fill)',
      border: '0',
      outline: '2px solid var(--electric-text)',
      outlineOffset: '2px',
      boxShadow: '0 0 14px var(--glow)',
    };
  } else if (checked) {
    boxStyle = {
      background: 'var(--electric-fill)',
      border: '0',
      boxShadow: '0 0 10px var(--glow-soft)',
    };
  } else if (isToday) {
    boxStyle = {
      background: 'var(--glow-soft)',
      border: '1.5px solid var(--electric-fill)',
      boxShadow: '0 0 12px var(--glow-soft)',
    };
  } else if (isFuture) {
    boxStyle = {
      background: 'transparent',
      border: '1px dashed var(--line)',
    };
  } else {
    boxStyle = {
      background: 'var(--off)',
      border: '1px solid var(--line)',
    };
  }

  return (
    <div
      className={`relative flex items-center justify-center h-[52px] w-full ${
        isToday ? 'bg-[var(--glow-soft)]' : ''
      }`}
    >
      {/* Horizontal 2px electric streak connectors */}
      {checked && linkL && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-[2px] w-1/2 z-0 bg-[var(--electric)] opacity-55"
        />
      )}
      {checked && linkR && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 h-[2px] w-1/2 z-0 bg-[var(--electric)] opacity-55"
        />
      )}

      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={`${habitName}, ${dateStr}: ${stateLabel}`}
        disabled={disabled || isFuture}
        onClick={handleToggle}
        className={[
          'print-keep relative z-10 w-[22px] h-[22px] rounded-none flex items-center justify-center transition-all duration-150 touch-manipulation select-none',
          'before:content-[""] before:absolute before:-inset-[11px] before:min-w-[44px] before:min-h-[44px]',
          isFuture
            ? 'cursor-default opacity-65'
            : 'cursor-pointer hover:border-[var(--electric)] active:scale-90',
          popping ? 'animate-cell-pop' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={boxStyle}
      >
        {checked && (
          <Check
            size={13}
            strokeWidth={3}
            className={`text-[var(--on-electric)] ${popping ? 'animate-check-pop' : ''}`}
          />
        )}
      </button>
    </div>
  );
}
