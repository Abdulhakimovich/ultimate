'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  LayoutGrid,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import {
  toDateString,
  getWeekDays,
  formatShortDotDate,
  isToday,
} from '@/lib/utils/dates';
import { isHabitCompletedOnDate } from '@/lib/utils/calculations';
import { getTasksForDateRange } from '@/lib/data/tasks';
import type { Task } from '@/lib/types';
import { useMounted } from '@/hooks/useMounted';
import HudPanel from '@/components/ui/HudPanel';
import IconSquare from '@/components/ui/IconSquare';
import Tag from '@/components/ui/Tag';
import ProgressBar from '@/components/ui/ProgressBar';
import Skeleton from '@/components/ui/Skeleton';

/**
 * Flat Weekly Planner analysis strip on Analytics:
 * task completion velocity, Mon-Sun micro-bars with crisp baseline on empty days, and weekly score.
 */
export default function WeeklyPlannerIndicator() {
  const mounted = useMounted();
  const [tasks, setTasks] = useState<Task[]>([]);

  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const allCompletions = useHabitsStore((s) => s.allCompletions);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const completionData = allCompletions.length > 0 ? allCompletions : completions;
  const today = useMemo(() => new Date(), []);
  const weekDays = useMemo(() => getWeekDays(today), [today]);

  useEffect(() => {
    if (weekDays.length === 7) {
      const startStr = toDateString(weekDays[0]);
      const endStr = toDateString(weekDays[6]);
      getTasksForDateRange(startStr, endStr)
        .then((loadedTasks) => setTasks(loadedTasks))
        .catch(console.error);
    }
  }, [weekDays]);

  const stats = useMemo(() => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((item) => item.completed).length;
    const remainingTasks = totalTasks - completedTasks;
    const taskRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const dailyBreakdown = weekDays.map((day, idx) => {
      const dStr = toDateString(day);
      const dayTasks = tasks.filter((item) => item.day_date === dStr);
      const dayDone = dayTasks.filter((item) => item.completed).length;
      const dayTotal = dayTasks.length;
      const dayPct = dayTotal > 0 ? Math.round((dayDone / dayTotal) * 100) : 0;

      const habitCount = habits.filter((h) =>
        isHabitCompletedOnDate(completionData, h.id, dStr),
      ).length;
      const habitPct =
        habits.length > 0 ? Math.round((habitCount / habits.length) * 100) : 0;

      return {
        weekday: tr.tracker.weekdays[idx],
        dateStr: dStr,
        dayNum: day.getDate(),
        total: dayTotal,
        done: dayDone,
        taskPct: dayPct,
        habitPct,
        isToday: isToday(day),
      };
    });

    const weekStartStr = toDateString(weekDays[0]);
    const weekEndStr = toDateString(weekDays[6]);
    const activeHabitIds = new Set(habits.map((h) => h.id));
    const weekHabitCheckins = completionData.filter(
      (c) =>
        activeHabitIds.has(c.habit_id) &&
        c.completed_date >= weekStartStr &&
        c.completed_date <= weekEndStr,
    ).length;
    const totalPossibleHabits = habits.length * 7;
    const habitRate =
      totalPossibleHabits > 0
        ? Math.round((weekHabitCheckins / totalPossibleHabits) * 100)
        : 0;

    const combinedScore =
      totalTasks > 0 && totalPossibleHabits > 0
        ? Math.round(taskRate * 0.6 + habitRate * 0.4)
        : totalTasks > 0
          ? taskRate
          : habitRate;

    let paceLabel = tr.analytics.sprintPaceStart;
    if (taskRate >= 80) paceLabel = tr.analytics.sprintPacePeak;
    else if (taskRate >= 50) paceLabel = tr.analytics.sprintPaceGood;
    else if (taskRate >= 20) paceLabel = tr.analytics.sprintPaceSteady;

    return {
      totalTasks,
      completedTasks,
      remainingTasks,
      taskRate,
      habitRate,
      combinedScore,
      dailyBreakdown,
      paceLabel,
    };
  }, [tasks, weekDays, habits, completionData, tr]);

  if (!mounted) {
    return <Skeleton height={210} />;
  }

  const weekRange = `${formatShortDotDate(weekDays[0])} — ${formatShortDotDate(weekDays[6])}`;

  return (
    <HudPanel className="p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <IconSquare size="sm">
            <LayoutGrid size={15} />
          </IconSquare>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
                {tr.analytics.weeklyPlannerAnalysis}
              </h2>
              <Tag variant={stats.taskRate >= 50 ? 'electric' : 'muted'}>
                <Zap size={12} />
                <span>{stats.paceLabel}</span>
              </Tag>
            </div>
            <p className="text-xs text-[var(--text-2)] mt-0.5 tabular-nums">
              {tr.analytics.weeklyPlannerSubtitle} · {weekRange}
            </p>
          </div>
        </div>

        <Link
          href="/planner"
          className="inline-flex min-h-[38px] items-center gap-1.5 border border-[var(--line-strong)] bg-[var(--raised)] px-3.5 py-1.5 font-display text-xs font-semibold uppercase tracking-[0.08em] text-[var(--electric-text)] hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] transition-colors shrink-0 self-start sm:self-auto"
        >
          <span>{tr.analytics.openPlanner}</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>

      {/* 3 Flat Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Tile 1: Weekly Task Execution */}
        <div className="p-4 border border-[var(--line)] bg-[var(--raised)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              {tr.analytics.sprintVelocity}
            </span>
            <Zap size={14} className="text-[var(--electric-text)]" />
          </div>

          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold tabular-nums leading-none text-[var(--electric-text)]">
              {stats.taskRate}%
            </span>
            <span className="text-xs tabular-nums text-[var(--muted)]">
              ({stats.completedTasks}/{stats.totalTasks})
            </span>
          </div>

          <ProgressBar value={stats.taskRate} height={6} />

          <div className="flex items-center justify-between text-xs text-[var(--text-2)] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 size={12} className="text-[var(--electric-text)]" />
              <span>
                {tr.analytics.tasksCompleted}: {stats.completedTasks}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--muted)]">
              <Clock size={12} />
              <span>
                {tr.analytics.tasksRemaining}: {stats.remainingTasks}
              </span>
            </span>
          </div>
        </div>

        {/* Tile 2: Mon-Sun Execution Micro-Bars */}
        <div className="p-4 border border-[var(--line)] bg-[var(--raised)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              {tr.analytics.dailyCompletion}
            </span>
            <span className="font-display text-xs uppercase text-[var(--muted)]">
              {tr.ui.today}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 h-20 items-end pt-1">
            {stats.dailyBreakdown.map((d) => {
              const hasActivity = d.total > 0 || d.habitPct > 0;
              const barPct =
                d.total > 0
                  ? d.taskPct
                  : d.habitPct > 0
                    ? Math.max(10, Math.round(d.habitPct * 0.5))
                    : 0;
              return (
                <div
                  key={d.dateStr}
                  className="flex flex-col items-center h-full justify-end group relative"
                >
                  <div className="w-full h-14 bg-[var(--panel)] border border-[var(--line)] flex items-end relative">
                    {!hasActivity ? (
                      <div className="w-full h-[2px] bg-[var(--line-strong)]" />
                    ) : (
                      <div
                        className="w-full transition-all duration-300"
                        style={{
                          height: `${Math.max(8, barPct)}%`,
                          background: d.isToday
                            ? 'var(--electric)'
                            : 'var(--electric-fill)',
                          opacity: d.taskPct > 0 || d.isToday ? 1 : 0.45,
                        }}
                      />
                    )}
                  </div>
                  <span
                    className="font-display text-xs mt-1.5 leading-none"
                    style={{
                      fontWeight: d.isToday ? 700 : 500,
                      color: d.isToday ? 'var(--electric-text)' : 'var(--muted)',
                    }}
                  >
                    {d.weekday}
                  </span>

                  <div className="pointer-events-none absolute bottom-full mb-1 hidden group-hover:block z-20 px-2 py-1 bg-[var(--panel)] border border-[var(--line-strong)] text-xs tabular-nums text-[var(--text)] whitespace-nowrap shadow-xl">
                    {d.dayNum}: {d.done}/{d.total} ({d.taskPct}%)
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tile 3: Combined Weekly Discipline Score */}
        <div className="p-4 border border-[var(--line)] bg-[var(--raised)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              {tr.analytics.weeklyDisciplineIndex}
            </span>
            <TrendingUp size={14} className="text-[var(--electric-text)]" />
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold tabular-nums leading-none text-[var(--text)]">
              {stats.combinedScore}
            </span>
            <span className="text-xs text-[var(--muted)]">/ 100</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between text-[var(--text-2)]">
                <span>{tr.planner.tasks}</span>
                <span className="font-display font-bold tabular-nums text-[var(--electric-text)]">
                  {stats.taskRate}%
                </span>
              </div>
              <ProgressBar value={stats.taskRate} height={4} />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[var(--text-2)]">
                <span>{tr.tracker.habits}</span>
                <span className="font-display font-bold tabular-nums text-[var(--text)]">
                  {stats.habitRate}%
                </span>
              </div>
              <ProgressBar value={stats.habitRate} height={4} />
            </div>
          </div>
        </div>
      </div>
    </HudPanel>
  );
}
