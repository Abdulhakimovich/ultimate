'use client';

import { useState, useRef, useCallback } from 'react';
import { usePlannerStore } from '@/store/plannerStore';

interface DailyNotesProps {
  title: string;
  dateStr: string;
  field: 'notes' | 'improvements' | 'gratitude';
  values: string[];
}

function normalizeFour(values: string[]): string[] {
  return values.length >= 4
    ? values.slice(0, 4)
    : [...values, ...Array(4 - values.length).fill('')];
}

/**
 * 4-line sharp reflection section inside DayColumn (Notes / Improvements / Gratitude).
 */
export default function DailyNotes({
  title,
  dateStr,
  field,
  values,
}: DailyNotesProps) {
  const [localValues, setLocalValues] = useState<string[]>(() =>
    normalizeFour(values),
  );
  const updateEntry = usePlannerStore((s) => s.updateEntry);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = useCallback(
    (index: number, value: string) => {
      setLocalValues((prev) => {
        const next = [...prev];
        next[index] = value;

        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
          updateEntry(dateStr, field, next);
        }, 450);

        return next;
      });
    },
    [dateStr, field, updateEntry],
  );

  return (
    <div className="space-y-1.5">
      <div className="font-display text-xs font-semibold uppercase tracking-[0.08em] px-2 py-1 bg-[var(--raised)] border border-[var(--line)] text-[var(--text-2)]">
        {title}
      </div>
      <div className="space-y-1">
        {localValues.map((val, i) => (
          <div key={i} className="flex items-center gap-1.5 px-1">
            <span className="font-display text-xs font-semibold tabular-nums w-4 shrink-0 text-[var(--muted)]">
              {i + 1}.
            </span>
            <input
              type="text"
              value={val}
              onChange={(e) => handleChange(i, e.target.value)}
              placeholder="..."
              className="flex-1 min-w-0 text-xs bg-transparent border-b border-[var(--line)] focus:border-[var(--electric)] text-[var(--text)] outline-none py-1 placeholder:text-[var(--muted)] transition-colors"
              aria-label={`${title} (${i + 1})`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
