'use client';

import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Printer,
} from 'lucide-react';
import { usePlannerStore } from '@/store/plannerStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import { toDateString, isToday, formatDotDate } from '@/lib/utils/dates';
import HudPanel from '@/components/ui/HudPanel';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import WeeklySummaryHeader from './WeeklySummaryHeader';
import DayColumn from './DayColumn';

/**
 * Weekly Planner container:
 * - Sharp HUD week navigator with Print/Export PDF button
 * - Single-row WeeklySummaryHeader + compact 7-day habit grid
 * - Mobile (<768px): 7 single-day tab selector + 1 column
 * - Desktop: responsive multi-col up to 7 equal columns at >=1280px (and on print)
 */
export default function WeeklyPlannerView() {
  const weekDays = usePlannerStore((s) => s.weekDays);
  const loadWeekData = usePlannerStore((s) => s.loadWeekData);
  const navigateWeek = usePlannerStore((s) => s.navigateWeek);
  const isLoading = usePlannerStore((s) => s.isLoading);

  const loadHabits = useHabitsStore((s) => s.loadHabits);
  const loadCompletions = useHabitsStore((s) => s.loadCompletions);

  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const [selectedMobileIdx, setSelectedMobileIdx] = useState<number | null>(null);

  useEffect(() => {
    loadHabits();
    loadWeekData();
  }, [loadHabits, loadWeekData]);

  useEffect(() => {
    if (weekDays.length === 0) return;
    const months = new Set(
      weekDays.map((d) => `${d.getFullYear()}-${d.getMonth() + 1}`),
    );
    months.forEach((m) => {
      const [y, mo] = m.split('-').map(Number);
      loadCompletions(y, mo);
    });
  }, [weekDays, loadCompletions]);

  if (isLoading || weekDays.length === 0) {
    return (
      <div className="space-y-5">
        <Skeleton height={56} />
        <Skeleton height={220} />
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-7 gap-3.5">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} height={360} />
          ))}
        </div>
      </div>
    );
  }

  const todayIdx = weekDays.findIndex((d) => isToday(d));
  const activeMobileIdx =
    selectedMobileIdx !== null
      ? Math.min(selectedMobileIdx, weekDays.length - 1)
      : todayIdx !== -1
        ? todayIdx
        : 0;

  const weekRangeLabel = `${formatDotDate(weekDays[0])} — ${formatDotDate(weekDays[6])}`;

  const handleNavigate = (dir: 'prev' | 'next') => {
    setSelectedMobileIdx(null);
    navigateWeek(dir);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Week Navigation Bar */}
      <HudPanel className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 flex-wrap no-print">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleNavigate('prev')}
          leftIcon={<ChevronLeft size={15} />}
          aria-label={tr.ui.prev}
        >
          <span className="hidden sm:inline">{tr.ui.prev}</span>
        </Button>

        <div className="flex items-center gap-2">
          <CalendarIcon size={15} className="text-[var(--electric-text)]" />
          <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.1em] tabular-nums text-[var(--text)]">
            {weekRangeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.print()}
            leftIcon={<Printer size={15} />}
            title={tr.planner.printWeeklyReview}
            aria-label={tr.planner.printWeeklyReview}
          >
            <span className="hidden md:inline">{tr.planner.printWeeklyReview}</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleNavigate('next')}
            rightIcon={<ChevronRight size={15} />}
            aria-label={tr.ui.next}
          >
            <span className="hidden sm:inline">{tr.ui.next}</span>
          </Button>
        </div>
      </HudPanel>

      {/* Print Sheet Header */}
      <div className="print-show pb-3 mb-2 border-b border-gray-300">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold font-display text-gray-900">
              {tr.planner.weeklyReviewTitle}
            </h1>
            <p className="text-xs text-gray-600 mt-0.5">
              {tr.planner.offlineJournalPrompt} • {weekRangeLabel}
            </p>
          </div>
          <div className="text-right text-xs text-gray-500 tabular-nums">
            {formatDotDate(new Date())}
          </div>
        </div>
      </div>

      {/* Summary Strip + Compact 7-day Habit Overview */}
      <WeeklySummaryHeader />

      {/* Mobile View (<768px): Single-Day Tab Selector */}
      <div className="md:hidden no-print space-y-3">
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((day, idx) => {
            const isSelected = activeMobileIdx === idx;
            const today = isToday(day);
            const isWeekend = idx >= 5;
            return (
              <button
                key={toDateString(day)}
                type="button"
                onClick={() => setSelectedMobileIdx(idx)}
                className={[
                  'min-h-[48px] flex flex-col items-center justify-center rounded-none border transition-colors cursor-pointer',
                  isSelected
                    ? 'bg-[var(--electric-fill)] border-[var(--electric)] text-[#FFFFFF] shadow-[0_0_12px_var(--glow-soft)]'
                    : today
                      ? 'bg-[var(--glow-soft)] border-[var(--electric)] text-[var(--electric-text)]'
                      : 'bg-[var(--panel)] border-[var(--line)] text-[var(--text-2)]',
                ].join(' ')}
              >
                <span
                  className="font-display text-xs font-semibold uppercase leading-none"
                  style={
                    !isSelected && !today && isWeekend
                      ? { color: 'var(--weekend)' }
                      : undefined
                  }
                >
                  {tr.tracker.weekdays[idx]}
                </span>
                <span className="font-display text-xs font-bold tabular-nums mt-1 leading-none">
                  {day.getDate()}
                </span>
              </button>
            );
          })}
        </div>

        <DayColumn
          key={`mobile-${toDateString(weekDays[activeMobileIdx])}`}
          date={weekDays[activeMobileIdx]}
          dayIndex={activeMobileIdx}
        />
      </div>

      {/* Desktop View (7 columns on xl / print, 3-4 cols on tablet md-lg) */}
      <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3.5 planner-print-grid">
        {weekDays.map((day, i) => (
          <DayColumn key={toDateString(day)} date={day} dayIndex={i} />
        ))}
      </div>
    </div>
  );
}
