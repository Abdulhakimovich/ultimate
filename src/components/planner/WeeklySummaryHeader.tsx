'use client';

import { useMemo, useRef } from 'react';
import { Zap, Calendar } from 'lucide-react';
import { usePlannerStore } from '@/store/plannerStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import { toDateString, formatShortDotDate, isToday } from '@/lib/utils/dates';
import {
  calculateTaskStats,
  calculateWeeklyProgress,
  isHabitCompletedOnDate,
  calculateHabitProgress,
} from '@/lib/utils/calculations';
import { getHabitDisplayName } from '@/lib/utils/habitDisplay';
import HudPanel from '@/components/ui/HudPanel';
import Ring from '@/components/ui/Ring';
import Checkbox from '@/components/ui/Checkbox';
import ProgressBar from '@/components/ui/ProgressBar';
import HabitIcon from '@/components/ui/HabitIcon';

/**
 * 3-column Weekly Planner HUD summary window:
 * 1) Left: Planner title, clickable week start date chip, and weekly task completion badge.
 * 2) Center: 7-day completed tasks bar chart + segmented circular progress Ring.
 * 3) Right: Compact scrollable 7-day weekly habit overview table.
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
  const dateInputRef = useRef<HTMLInputElement>(null);

  const dailyChartData = useMemo(() => {
    return weekDays.map((day, i) => {
      const dateStr = toDateString(day);
      const tasks = tasksByDate[dateStr] || [];
      const stats = calculateTaskStats(tasks);
      return {
        dateStr,
        label: tr.tracker.weekdays[i],
        completed: stats.completed,
        total: stats.total,
        isToday: isToday(day),
        isWeekend: i >= 5,
      };
    });
  }, [weekDays, tasksByDate, tr.tracker.weekdays]);

  const maxDailyCompleted = useMemo(
    () => Math.max(...dailyChartData.map((d) => d.completed), 1),
    [dailyChartData],
  );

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

  const matrixGridCols =
    'grid-cols-[minmax(66px,1fr)_repeat(7,22px)_56px] sm:grid-cols-[minmax(120px,1fr)_repeat(7,28px)_64px] lg:grid-cols-[minmax(82px,1fr)_repeat(7,22px)_54px] xl:grid-cols-[minmax(115px,1fr)_repeat(7,26px)_60px] gap-0.5 sm:gap-1.5 lg:gap-1 xl:gap-1.5';

  return (
    <HudPanel className="p-4 sm:p-5 lg:p-5 xl:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.85fr)_auto_minmax(0,1.25fr)] gap-5 lg:gap-0 items-center">
        {/* Left: Planner Title + Week Start Picker + Velocity Badge */}
        <div className="flex flex-col justify-center lg:pr-3 xl:pr-6">
          <h1 className="font-display text-lg sm:text-xl font-bold tracking-[-0.01em] text-[var(--text)]">
            {tr.planner.title}
          </h1>

          <label
            onClick={() => {
              try {
                dateInputRef.current?.showPicker?.();
              } catch {}
            }}
            className="mt-3 inline-flex w-fit items-center gap-2 text-xs text-[var(--text-2)] cursor-pointer focus-within:outline-2 focus-within:outline-[var(--focus-ring)] focus-within:outline-offset-2"
          >
            <span>{tr.planner.weekStart}:</span>
            <span className="inline-flex min-h-[32px] items-center gap-1.5 border border-[var(--line-strong)] bg-[var(--glow-soft)] px-2.5 py-1 font-display text-xs font-bold tabular-nums text-[var(--electric-text)] hover:border-[var(--electric)] transition-colors">
              <Calendar size={12} className="shrink-0" aria-hidden="true" />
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

          <div className="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 border border-[var(--electric)] bg-[var(--glow-soft)] px-2.5 py-1 font-display text-xs font-bold tabular-nums text-[var(--electric-text)]">
              <Zap size={12} className="shrink-0" aria-hidden="true" />
              <span>
                {weeklyStats.percentage}% {tr.planner.overallProgress}
              </span>
            </span>

            <span className="font-display text-xs tabular-nums text-[var(--muted)]">
              {weeklyStats.totalCompleted}/{weeklyStats.totalTasks}{' '}
              {tr.planner.completed}
            </span>
          </div>
        </div>

        {/* Center: 7-Day Task Bar Chart + Progress Ring */}
        <div className="flex flex-col sm:flex-row items-center justify-around lg:justify-center gap-5 lg:gap-3 xl:gap-6 py-4 lg:py-2 border-y lg:border-y-0 lg:border-x border-[var(--line)] lg:px-3 xl:px-6">
          {/* Daily Tasks Completed Bar Chart */}
          <div
            className="w-[210px] xl:w-[216px] shrink-0"
            role="img"
            aria-label={`${tr.analytics.dailyCompletion}: ${weeklyStats.totalCompleted}/${weeklyStats.totalTasks}`}
          >
            <div className="relative h-[88px] border-b border-[var(--line-strong)]">
              {/* Faint dashed gridlines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col justify-between"
              >
                <div className="border-t border-dashed border-[var(--line)]" />
                <div className="border-t border-dashed border-[var(--line)]" />
                <div className="border-t border-dashed border-[var(--line)]" />
                <span />
              </div>

              {/* 7 Bars */}
              <div className="relative z-10 grid h-full grid-cols-7 gap-1 items-end px-0.5">
                {dailyChartData.map((d) => {
                  const pct =
                    d.completed > 0
                      ? Math.max(
                          8,
                          Math.round((d.completed / maxDailyCompleted) * 100),
                        )
                      : 0;
                  return (
                    <div
                      key={d.dateStr}
                      className="group relative flex h-full items-end justify-center"
                      title={`${d.label}: ${d.completed}/${d.total} ${tr.planner.tasks}`}
                    >
                      {d.completed > 0 && (
                        <div
                          className="w-3.5 xl:w-4 rounded-none transition-[height] duration-300"
                          style={{
                            height: `${pct}%`,
                            background: d.isToday
                              ? 'var(--electric)'
                              : 'var(--electric-fill)',
                            boxShadow: '0 0 8px var(--glow-soft)',
                          }}
                        />
                      )}
                      {/* Hover tooltip */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity z-20 whitespace-nowrap border border-[var(--line-strong)] bg-[var(--panel)] px-1.5 py-0.5 font-display text-xs font-bold tabular-nums text-[var(--text)] shadow-lg"
                      >
                        {d.completed}/{d.total}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Weekday X-axis labels */}
            <div className="grid grid-cols-7 gap-1 pt-1.5 px-0.5">
              {dailyChartData.map((d) => (
                <span
                  key={d.dateStr}
                  className="text-center font-display text-xs leading-none whitespace-nowrap"
                  style={{
                    fontWeight: d.isToday ? 700 : 500,
                    color: d.isToday ? 'var(--electric-text)' : 'var(--muted)',
                  }}
                >
                  {d.label}
                </span>
              ))}
            </div>
          </div>

          {/* Segmented Progress Ring + Total Completed Underneath */}
          <div className="flex flex-col items-center shrink-0">
            <Ring
              percentage={weeklyStats.percentage}
              size={84}
              strokeWidth={8}
              segments={16}
              centerNode={
                <span className="text-[15px] font-bold tabular-nums">
                  {weeklyStats.percentage}%
                </span>
              }
            />
            <span className="mt-2 font-display text-xs font-bold tabular-nums text-center text-[var(--electric-text)] whitespace-nowrap">
              {weeklyStats.totalCompleted} / {weeklyStats.totalTasks}{' '}
              {tr.planner.completed}
            </span>
          </div>
        </div>

        {/* Right: Compact Scrollable 7-Day Weekly Habit Overview */}
        <div className="lg:pl-3 xl:pl-6 min-w-0">
          <h2 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-center text-[var(--electric-text)] mb-2.5">
            {tr.planner.habitTracker}
          </h2>

          {habits.length === 0 ? (
            <p className="text-xs text-center py-4 text-[var(--text-2)]">
              {tr.tracker.noHabits}
            </p>
          ) : (
            <div>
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

              {/* Scrollable Habit Rows */}
              <div className="max-h-[290px] overflow-y-auto px-1 divide-y divide-[var(--line)] print:max-h-none print:overflow-visible">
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

                      <div className="flex items-center justify-end pl-1">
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
            </div>
          )}
        </div>
      </div>
    </HudPanel>
  );
}
