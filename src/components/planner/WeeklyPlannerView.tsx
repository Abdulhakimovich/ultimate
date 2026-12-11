'use client';

import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Printer,
  Info,
  X,
} from 'lucide-react';
import { usePlannerStore } from '@/store/plannerStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { useMounted } from '@/hooks/useMounted';
import { t } from '@/lib/i18n';
import { toDateString, isToday, formatDotDate } from '@/lib/utils/dates';
import HudPanel from '@/components/ui/HudPanel';
import Button from '@/components/ui/Button';
import IconSquare from '@/components/ui/IconSquare';
import Skeleton from '@/components/ui/Skeleton';
import WeeklySummaryHeader from './WeeklySummaryHeader';
import DayColumn from './DayColumn';

const STARTER_HINT_STORAGE_KEY = 'ult_planner_starter_hint_dismissed';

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

  const habits = useHabitsStore((s) => s.habits);
  const loadHabits = useHabitsStore((s) => s.loadHabits);
  const loadCompletions = useHabitsStore((s) => s.loadCompletions);

  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const mounted = useMounted();
  const [selectedMobileIdx, setSelectedMobileIdx] = useState<number | null>(null);
  const [hintDismissed, setHintDismissed] = useState(false);

  const showStarterHint =
    mounted &&
    !hintDismissed &&
    habits.length > 0 &&
    (() => {
      try {
        return localStorage.getItem(STARTER_HINT_STORAGE_KEY) !== '1';
      } catch {
        return false;
      }
    })();

  const dismissStarterHint = () => {
    setHintDismissed(true);
    try {
      localStorage.setItem(STARTER_HINT_STORAGE_KEY, '1');
    } catch {}
  };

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
      {/* Page Header: Title, Week Navigator (44px touch square buttons) & Print/PDF */}
      <HudPanel className="px-4 sm:px-6 py-4 space-y-3 no-print">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <IconSquare size="md" active>
              <CalendarIcon size={17} />
            </IconSquare>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-[-0.015em] text-[var(--text)]">
                {tr.planner.title}
              </h1>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.1em] tabular-nums text-[var(--text-2)] mt-0.5">
                {weekRangeLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleNavigate('prev')}
                aria-label={tr.ui.prev}
                title={tr.ui.prev}
                className="inline-flex w-11 h-11 min-w-[44px] min-h-[44px] md:w-10 md:h-10 md:min-w-[40px] md:min-h-[40px] items-center justify-center border border-[var(--line-strong)] bg-[var(--raised)] text-[var(--text)] hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] transition-colors cursor-pointer"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('next')}
                aria-label={tr.ui.next}
                title={tr.ui.next}
                className="inline-flex w-11 h-11 min-w-[44px] min-h-[44px] md:w-10 md:h-10 md:min-w-[40px] md:min-h-[40px] items-center justify-center border border-[var(--line-strong)] bg-[var(--raised)] text-[var(--text)] hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] transition-colors cursor-pointer"
              >
                <ChevronRight size={17} />
              </button>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.print()}
              leftIcon={<Printer size={15} />}
              title={tr.planner.printWeeklyReview}
              aria-label={tr.planner.printWeeklyReview}
            >
              <span>{tr.planner.printWeeklyReview}</span>
            </Button>
          </div>
        </div>

        {/* One-line dismissible starter habits hint shown once */}
        {showStarterHint && habits.length > 0 && (
          <div
            role="status"
            className="flex items-center justify-between gap-2.5 border border-[var(--line-strong)] bg-[var(--glow-soft)] px-3 py-2 text-xs text-[var(--text)]"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Info size={14} className="shrink-0 text-[var(--electric-text)]" />
              <span className="truncate sm:whitespace-normal">{tr.planner.starterHint}</span>
            </span>
            <button
              type="button"
              onClick={dismissStarterHint}
              aria-label={tr.planner.dismissHint}
              title={tr.planner.dismissHint}
              className="inline-flex w-8 h-8 min-w-[32px] min-h-[32px] shrink-0 items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </HudPanel>

      {/* Print Sheet Header */}
      <div className="print-show pb-3 mb-2 border-b border-[var(--line-strong)]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold font-display text-[var(--text)]">
              {tr.planner.weeklyReviewTitle}
            </h1>
            <p className="text-xs text-[var(--text-2)] mt-0.5">
              {tr.planner.offlineJournalPrompt} • {weekRangeLabel}
            </p>
          </div>
          <div className="text-right text-xs text-[var(--muted)] tabular-nums">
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
                    ? 'bg-[var(--electric-fill)] border-[var(--electric)] text-[var(--on-electric)] shadow-[0_0_12px_var(--glow-soft)]'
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
