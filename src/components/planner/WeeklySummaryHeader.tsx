'use client';

import { useMemo } from 'react';
import { Calendar } from 'lucide-react';
import { usePlannerStore } from '@/store/plannerStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import { toDateString, formatShortDotDate } from '@/lib/utils/dates';
import {
  calculateTaskStats,
  calculateWeeklyProgress,
  isHabitCompletedOnDate,
  calculateHabitProgress,
} from '@/lib/utils/calculations';
import { getHabitDisplayName } from '@/lib/utils/habitDisplay';
import HudPanel from '@/components/ui/HudPanel';
import SegmentedBar from '@/components/ui/SegmentedBar';
import Checkbox from '@/components/ui/Checkbox';
import ProgressBar from '@/components/ui/ProgressBar';
import HabitIcon from '@/components/ui/HabitIcon';

/**
 * Planner summary header:
 * 1) One-row strip with Week start date picker, Tasks done this week + SegmentedBar, and Weekly score.
 * 2) Compact 7-column weekly habit matrix with zero inner horizontal scrollbar.
 */
export default function WeeklySummaryHeader() {
  const weekDays = usePlannerStore((s) => s.weekDays);
  const tasksByDate = usePlannerStore((s) => s.tasksByDate);
  const setCurrentWeek = usePlannerStore((s) => s.setCurrentWeek);
  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const toggleCompletion = useHabitsStore((s) => s.toggleCompletion);

  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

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
        return isHabitCompletedOnDate(completions, habit.id, dateStr);
      });
      const completed = weekCompletions.filter(Boolean).length;
      return {
        habit,
        weekCompletions,
        progress: calculateHabitProgress(completed, 7),
      };
    });
  }, [habits, weekDays, completions]);

  if (weekDays.length === 0) return null;

  return (
    <HudPanel className="p-5 sm:p-6 space-y-5">
      {/* One-row Summary Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 pb-5 border-b border-[var(--line)]">
        {/* Left: Planner label + accessible week date selector */}
        <div className="flex items-center justify-between lg:justify-start gap-4 flex-wrap">
          <h1 className="font-display text-lg sm:text-xl font-bold tracking-[-0.01em] text-[var(--text)]">
            {tr.planner.title}
          </h1>

          <label className="inline-flex min-h-[38px] items-center gap-2 border border-[var(--line-strong)] bg-[var(--raised)] px-3 py-1.5 text-xs text-[var(--text-2)] hover:border-[var(--electric)] cursor-pointer transition-colors">
            <Calendar size={14} className="text-[var(--electric-text)]" />
            <span>{tr.planner.weekStart}:</span>
            <strong className="font-display font-bold tabular-nums text-[var(--text)]">
              {weekDays[0] && formatShortDotDate(weekDays[0])}
            </strong>
            <input
              type="date"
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
        </div>

        {/* Center: Tasks done this week + 7 skewed segments */}
        <div className="flex-1 lg:max-w-md space-y-2">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-display font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              {tr.analytics.sprintVelocity}
            </span>
            <span className="font-display font-bold tabular-nums text-[var(--text)]">
              {weeklyStats.totalCompleted} / {weeklyStats.totalTasks}{' '}
              <span className="font-normal text-[var(--text-2)]">
                {tr.planner.completed.toLowerCase()}
              </span>
            </span>
          </div>

          <SegmentedBar
            value={weeklyStats.percentage}
            segments={7}
            ariaLabel={`${tr.analytics.sprintVelocity}: ${weeklyStats.percentage}%`}
          />
        </div>

        {/* Right: Weekly score */}
        <div className="flex items-baseline justify-between lg:justify-end gap-3 border-t lg:border-t-0 pt-3 lg:pt-0 border-[var(--line)]">
          <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            {tr.analytics.weeklyDisciplineIndex}
          </span>
          <span className="font-display text-2xl sm:text-[28px] font-bold tabular-nums leading-none text-[var(--electric-text)]">
            {weeklyStats.percentage}%
          </span>
        </div>
      </div>

      {/* Compact 7-Column Weekly Habit Matrix (no inner scroll) */}
      <div className="space-y-3">
        <h2 className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
          {tr.planner.habitTracker}
        </h2>

        {habits.length === 0 ? (
          <p className="text-xs text-[var(--text-2)]">{tr.tracker.noHabits}</p>
        ) : (
          <div className="space-y-1">
            {/* Header row */}
            <div className="grid grid-cols-[minmax(0,1fr)_repeat(7,26px)_44px] sm:grid-cols-[minmax(140px,1fr)_repeat(7,34px)_96px] items-center gap-1 sm:gap-2 pb-2 border-b border-[var(--line)] font-display text-xs font-semibold uppercase text-[var(--muted)]">
              <span>{tr.tracker.habit}</span>
              {tr.tracker.weekdays.map((wd, i) => (
                <span
                  key={wd}
                  className="text-center"
                  style={{ color: i >= 5 ? 'var(--weekend)' : 'var(--muted)' }}
                >
                  {wd}
                </span>
              ))}
              <span className="text-right">{tr.tracker.progressCol}</span>
            </div>

            {/* Habit rows */}
            {habitWeekData.map(({ habit, weekCompletions, progress }) => {
              const displayName = getHabitDisplayName(habit, language);
              return (
                <div
                  key={habit.id}
                  className="grid grid-cols-[minmax(0,1fr)_repeat(7,26px)_44px] sm:grid-cols-[minmax(140px,1fr)_repeat(7,34px)_96px] items-center gap-1 sm:gap-2 py-2 border-b border-[var(--line)] last:border-b-0"
                >
                  <div
                    className="flex items-center gap-2 min-w-0 pr-1"
                    title={displayName}
                  >
                    <HabitIcon
                      icon={habit.icon}
                      size={14}
                      className="shrink-0 text-[var(--electric-text)]"
                    />
                    <span className="truncate text-xs sm:text-sm font-medium text-[var(--text)]">
                      {displayName}
                    </span>
                  </div>

                  {weekCompletions.map((checked, di) => (
                    <div key={di} className="flex justify-center">
                      <Checkbox
                        checked={checked}
                        onChange={() =>
                          toggleCompletion(habit.id, toDateString(weekDays[di]))
                        }
                        size="sm"
                        ariaLabel={`${displayName} — ${tr.tracker.weekdays[di]}`}
                      />
                    </div>
                  ))}

                  <div className="flex items-center justify-end gap-2">
                    <ProgressBar
                      value={progress}
                      height={4}
                      className="w-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </HudPanel>
  );
}
