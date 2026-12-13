'use client';

import { useMemo, useRef, useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { usePlannerStore } from '@/store/plannerStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import type { Habit } from '@/lib/types';
import { toDateString, formatShortDotDate } from '@/lib/utils/dates';
import {
  calculateTaskStats,
  calculateWeeklyProgress,
  isHabitCompletedOnDate,
  calculateHabitProgress,
} from '@/lib/utils/calculations';
import { getHabitDisplayName } from '@/lib/utils/habitDisplay';
import { useToast } from '@/hooks/useToast';
import HudPanel from '@/components/ui/HudPanel';
import Ring from '@/components/ui/Ring';
import SegmentedBar from '@/components/ui/SegmentedBar';
import Checkbox from '@/components/ui/Checkbox';
import ProgressBar from '@/components/ui/ProgressBar';
import HabitIcon from '@/components/ui/HabitIcon';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import AddHabitModal from '@/components/tracker/AddHabitModal';

/**
 * Single-row Weekly Planner summary strip:
 * 1) Left: Week start picker + Tasks done this week (number + SegmentedBar).
 * 2) Center: Weekly score segmented Ring.
 * 3) Right: Full-height 7-column Weekly Habit Overview (no nested vertical scroll;
 *    scrolls horizontally with a right fade edge at 390px) with add & delete actions.
 */
export default function WeeklySummaryHeader() {
  const weekDays = usePlannerStore((s) => s.weekDays);
  const tasksByDate = usePlannerStore((s) => s.tasksByDate);
  const setCurrentWeek = usePlannerStore((s) => s.setCurrentWeek);
  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const allCompletions = useHabitsStore((s) => s.allCompletions);
  const toggleCompletion = useHabitsStore((s) => s.toggleCompletion);
  const addHabit = useHabitsStore((s) => s.addHabit);
  const deleteHabit = useHabitsStore((s) => s.deleteHabit);
  const setHabitTarget = useHabitsStore((s) => s.setHabitTarget);

  const language = useLanguageStore((s) => s.language);
  const tr = t(language);
  const { toast } = useToast();
  const dateInputRef = useRef<HTMLInputElement>(null);
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [habitToDelete, setHabitToDelete] = useState<Habit | null>(null);

  const habitCompletionsSource =
    allCompletions.length > 0 ? allCompletions : completions;

  const weeklyStats = useMemo(() => {
    const dailyStats = weekDays.map((day) => {
      const dateStr = toDateString(day);
      const tasks = tasksByDate[dateStr] || [];
      return calculateTaskStats(tasks);
    });
    return calculateWeeklyProgress(dailyStats);
  }, [weekDays, tasksByDate]);

  const habitWeekData = useMemo(() => {
    return habits.map((habit) => {
      const weekCompletions = weekDays.map((day) => {
        const dateStr = toDateString(day);
        return isHabitCompletedOnDate(habitCompletionsSource, habit.id, dateStr);
      });
      const completed = weekCompletions.filter(Boolean).length;
      return {
        habit,
        weekCompletions,
        progress: calculateHabitProgress(completed, 7),
      };
    });
  }, [habits, weekDays, habitCompletionsSource]);

  const weeklyScore = useMemo(() => {
    const habitDone = habitWeekData.reduce(
      (sum, item) => sum + item.weekCompletions.filter(Boolean).length,
      0,
    );
    const habitPossible = habits.length * 7;
    const habitRate =
      habitPossible > 0 ? Math.round((habitDone / habitPossible) * 100) : 0;

    if (weeklyStats.totalTasks > 0 && habitPossible > 0) {
      return Math.round(weeklyStats.percentage * 0.6 + habitRate * 0.4);
    }
    return weeklyStats.totalTasks > 0 ? weeklyStats.percentage : habitRate;
  }, [habitWeekData, habits.length, weeklyStats]);

  const filledTaskSegments =
    weeklyStats.totalTasks > 0
      ? Math.max(
          weeklyStats.totalCompleted > 0 ? 1 : 0,
          Math.round((weeklyStats.percentage / 100) * 7),
        )
      : 0;

  const confirmDeleteHabit = () => {
    if (!habitToDelete) return;
    const name = getHabitDisplayName(habitToDelete, language);
    deleteHabit(habitToDelete.id);
    toast({ message: `${name}: ${tr.toast.habitDeleted}`, variant: 'info' });
    setHabitToDelete(null);
  };

  if (weekDays.length === 0) return null;

  const matrixGridCols =
    'grid-cols-[minmax(112px,1fr)_repeat(7,24px)_78px] lg:grid-cols-[minmax(108px,1fr)_repeat(7,24px)_76px] xl:grid-cols-[minmax(128px,1fr)_repeat(7,26px)_84px] gap-1.5';

  return (
    <HudPanel className="p-4 sm:p-5 xl:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(240px,0.85fr)_auto_minmax(0,1.4fr)] gap-5 lg:gap-0 items-center">
        {/* Left: Week Start Picker + Tasks Done This Week (Number + SegmentedBar) */}
        <div className="flex flex-col justify-center gap-4 lg:pr-5">
          <label
            onClick={() => {
              try {
                dateInputRef.current?.showPicker?.();
              } catch {}
            }}
            className="inline-flex w-fit items-center gap-2 text-xs text-[var(--text-2)] cursor-pointer focus-within:outline-2 focus-within:outline-[var(--focus-ring)] focus-within:outline-offset-2"
          >
            <span>{tr.planner.weekStart}:</span>
            <span className="inline-flex min-h-[34px] items-center gap-1.5 border border-[var(--line-strong)] bg-[var(--glow-soft)] px-2.5 py-1 font-display text-xs font-bold tabular-nums text-[var(--electric-text)] hover:border-[var(--electric)] transition-colors">
              <Calendar size={13} className="shrink-0" aria-hidden="true" />
              <span>{weekDays[0] && formatShortDotDate(weekDays[0])}</span>
            </span>
            <input
              ref={dateInputRef}
              type="date"
              aria-label={tr.planner.weekStart}
              className="sr-only"
              value={weekDays[0] ? toDateString(weekDays[0]) : ''}
              onChange={(e) => {
                if (e.target.value) {
                  const [y, m, d] = e.target.value.split('-').map(Number);
                  setCurrentWeek(new Date(y, m - 1, d));
                }
              }}
            />
          </label>

          <div className="space-y-2">
            <span className="block font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
              {tr.analytics.sprintVelocity}
            </span>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-[28px] font-bold tabular-nums leading-none text-[var(--text)]">
                {weeklyStats.totalCompleted}
                <span className="text-base font-medium text-[var(--muted)]">
                  /{weeklyStats.totalTasks}
                </span>
              </span>
              <span className="font-display text-xs font-bold tabular-nums text-[var(--electric-text)]">
                {weeklyStats.percentage}%
              </span>
            </div>
            <SegmentedBar filled={filledTaskSegments} segments={7} size="md" />
          </div>
        </div>

        {/* Center: Weekly Score */}
        <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-4 sm:gap-2 py-4 lg:py-2 border-y lg:border-y-0 lg:border-x border-[var(--line)] lg:px-6 shrink-0">
          <div className="sm:text-center space-y-0.5">
            <span className="block font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
              {tr.analytics.weeklyDisciplineIndex}
            </span>
            <span className="block text-xs text-[var(--text-2)] tabular-nums sm:hidden">
              {weeklyScore}% · {weeklyStats.totalCompleted}/{weeklyStats.totalTasks}
            </span>
          </div>

          <Ring
            percentage={weeklyScore}
            size={84}
            strokeWidth={8}
            segments={16}
            centerNode={
              <span className="text-base font-bold tabular-nums">
                {weeklyScore}%
              </span>
            }
          />
        </div>

        {/* Right: 7-Column Weekly Habit Overview (horizontal scroll + fade edge on narrow viewports) */}
        <div className="lg:pl-5 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[var(--electric-text)]">
              {tr.planner.habitTracker}
            </h2>
            <button
              type="button"
              onClick={() => setShowAddHabit(true)}
              aria-label={tr.tracker.addHabit}
              title={tr.tracker.addHabit}
              className="no-print inline-flex items-center gap-1 min-h-[32px] px-2.5 border border-[var(--line-strong)] bg-[var(--raised)] font-display text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-2)] hover:border-[var(--electric)] hover:text-[var(--electric-text)] transition-colors cursor-pointer shrink-0"
            >
              <Plus size={12} />
              <span>{tr.tracker.addHabit}</span>
            </button>
          </div>

          {habits.length === 0 ? (
            <div className="py-4 text-center space-y-2.5 border border-[var(--line)] bg-[var(--raised)]/50 px-3">
              <p className="text-xs text-[var(--text-2)]">
                {tr.tracker.noHabits}
              </p>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus size={14} />}
                onClick={() => setShowAddHabit(true)}
              >
                {tr.tracker.addHabit}
              </Button>
            </div>
          ) : (
            <div className="relative">
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[400px] sm:min-w-0">
                  {/* Pinned Column Headers */}
                  <div
                    className={`grid ${matrixGridCols} items-center pb-1.5 px-1 border-b border-[var(--line)] font-display text-xs font-semibold text-[var(--text-2)]`}
                  >
                    <span className="truncate">{tr.tracker.habit}</span>
                    {tr.tracker.weekdays.map((wd, i) => (
                      <span
                        key={wd}
                        className="text-center whitespace-nowrap"
                        style={{
                          color: i >= 5 ? 'var(--weekend)' : 'var(--text-2)',
                        }}
                      >
                        {wd}
                      </span>
                    ))}
                    <span className="text-right truncate">
                      {tr.tracker.progressCol}
                    </span>
                  </div>

                  {/* Habit Rows (full list, no vertical inner scroll) */}
                  <div className="px-1 divide-y divide-[var(--line)]">
                    {habitWeekData.map(({ habit, weekCompletions, progress }) => {
                      const displayName = getHabitDisplayName(habit, language);
                      return (
                        <div
                          key={habit.id}
                          className={`grid ${matrixGridCols} items-center py-1.5`}
                        >
                          <div
                            className="flex items-center gap-1.5 min-w-0 pr-1"
                            title={displayName}
                          >
                            <HabitIcon
                              icon={habit.icon}
                              size={13}
                              className="shrink-0 text-[var(--electric-text)]"
                            />
                            <span className="truncate text-xs font-medium text-[var(--text)]">
                              {displayName}
                            </span>
                          </div>

                          {weekCompletions.map((checked, di) => (
                            <div key={di} className="flex justify-center">
                              <Checkbox
                                checked={checked}
                                disabled={toDateString(weekDays[di]) > toDateString(new Date())}
                                onChange={() =>
                                  toggleCompletion(
                                    habit.id,
                                    toDateString(weekDays[di]),
                                  )
                                }
                                size="sm"
                                ariaLabel={`${displayName} — ${tr.tracker.weekdays[di]}`}
                              />
                            </div>
                          ))}

                          <div className="flex items-center justify-end gap-1.5 pl-1">
                            <ProgressBar
                              value={progress}
                              height={4}
                              className="w-10 xl:w-11 shrink-0"
                            />
                            <button
                              type="button"
                              onClick={() => setHabitToDelete(habit)}
                              aria-label={`${displayName}: ${tr.tracker.deleteHabit}`}
                              title={tr.tracker.deleteHabit}
                              className="no-print inline-flex w-8 h-8 items-center justify-center rounded-none text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Visible horizontal scroll fade edge on narrow mobile viewports */}
              <div
                aria-hidden="true"
                className="sm:hidden pointer-events-none absolute top-0 right-0 bottom-0 w-7"
                style={{
                  background: 'linear-gradient(to left, var(--panel) 10%, transparent)',
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Add Habit Modal directly from Weekly Planner */}
      <AddHabitModal
        isOpen={showAddHabit}
        onClose={() => setShowAddHabit(false)}
        onSave={({ target, ...fields }) => {
          const newHabit = addHabit(fields);
          if (target) setHabitTarget(newHabit.id, target);
          toast({ message: tr.toast.habitAdded, variant: 'success' });
          setShowAddHabit(false);
        }}
        existingHabits={habits}
      />

      {/* Delete Habit Confirmation Modal */}
      <Modal
        isOpen={Boolean(habitToDelete)}
        onClose={() => setHabitToDelete(null)}
        title={tr.tracker.deleteHabit}
        size="sm"
      >
        {habitToDelete && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="text-sm text-[var(--text-2)] leading-relaxed">
                {tr.tracker.deleteConfirm}{' '}
                <strong className="font-semibold text-[var(--text)]">
                  {getHabitDisplayName(habitToDelete, language)}
                </strong>
              </p>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                {tr.tracker.deleteConfirmWarning}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setHabitToDelete(null)}
              >
                {tr.ui.cancel}
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={confirmDeleteHabit}
              >
                {tr.tracker.deleteHabit}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </HudPanel>
  );
}
