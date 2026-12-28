'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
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
  const [focused, setFocused] = useState(false);
  const updateEntry = usePlannerStore((s) => s.updateEntry);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<string[] | null>(null);

  // The mobile and desktop layouts each mount a copy of this section, so take
  // over newer stored text whenever the user is not typing in this one.
  const storedKey = JSON.stringify(normalizeFour(values));
  const [seenKey, setSeenKey] = useState(storedKey);
  if (!focused && seenKey !== storedKey) {
    setSeenKey(storedKey);
    setLocalValues(normalizeFour(values));
  }

  const flush = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    updateEntry(dateStr, field, pending);
  }, [dateStr, field, updateEntry]);

  // Save what is still waiting if the section closes or the week changes
  useEffect(() => flush, [flush]);

  const handleChange = (index: number, value: string) => {
    const next = [...localValues];
    next[index] = value;
    setLocalValues(next);
    pendingRef.current = next;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(flush, 450);
  };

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
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false);
                flush();
              }}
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
