'use client';

import { useMemo } from 'react';
import { TrendingUp, Trophy, Target } from 'lucide-react';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import { toDateString, startOfMonth, endOfMonth } from '@/lib/utils/dates';
import { countCompletionsInRange, isHabitCompletedOnDate } from '@/lib/utils/calculations';
import { getDaysUnit } from '@/lib/utils/plural';
import StatCard from '@/components/ui/StatCard';

/**
 * 3 KPI StatCards below TodayHero (Month Progress, Best Streak, Average Completion).
 */
export default function MonthStatsCards() {
  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const currentMonth = useHabitsStore((s) => s.currentMonth);
  const monthlyGoal = useHabitsStore((s) => s.monthlyGoal);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const startStr = toDateString(startOfMonth(currentMonth));
  const endStr = toDateString(endOfMonth(currentMonth));
  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0,
  ).getDate();

  const { totalCompleted, plannedCheckins, monthPct } = useMemo(() => {
    if (habits.length === 0) {
      return { totalCompleted: 0, plannedCheckins: 0, monthPct: 0 };
    }
    let total = 0;
    let planned = 0;
    for (const habit of habits) {
      const done = countCompletionsInRange(completions, habit.id, startStr, endStr);
      const target = monthlyGoal?.habit_targets?.[habit.id] ?? daysInMonth;
      total += done;
      planned += target;
    }
    const pct = planned > 0 ? Math.round((total / planned) * 100) : 0;
    return { totalCompleted: total, plannedCheckins: planned, monthPct: pct };
  }, [habits, completions, startStr, endStr, monthlyGoal, daysInMonth]);

  const bestStreak = useMemo(() => {
    if (habits.length === 0) return 0;
    let maxStreak = 0;

    for (const habit of habits) {
      let streak = 0;
      let cur = 0;
      for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
        const dStr = toDateString(d);
        if (isHabitCompletedOnDate(completions, habit.id, dStr)) {
          cur++;
          streak = Math.max(streak, cur);
        } else {
          cur = 0;
        }
      }
      maxStreak = Math.max(maxStreak, streak);
    }
    return maxStreak;
  }, [habits, completions, currentMonth, daysInMonth]);

  const avgCompletionPct = useMemo(() => {
    if (habits.length === 0) return 0;
    const now = new Date();
    const nowMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const selectedMonthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);

    if (selectedMonthStart > nowMonthStart) return 0;

    const isCurrentMonth =
      now.getFullYear() === currentMonth.getFullYear() &&
      now.getMonth() === currentMonth.getMonth();

    const maxDay = isCurrentMonth ? Math.min(now.getDate(), daysInMonth) : daysInMonth;
    if (maxDay === 0) return 0;

    let dayPctsSum = 0;
    for (let day = 1; day <= maxDay; day++) {
      const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
      const dStr = toDateString(d);
      const doneCount = habits.filter((h) =>
        isHabitCompletedOnDate(completions, h.id, dStr),
      ).length;
      dayPctsSum += (doneCount / habits.length) * 100;
    }

    return Math.round(dayPctsSum / maxDay);
  }, [habits, completions, currentMonth, daysInMonth]);

  if (habits.length === 0) return null;

  return (
    <section
      aria-label="Month statistics"
      className="hidden md:grid grid-cols-3 gap-5"
    >
      <StatCard
        label={tr.tracker.monthProgress}
        value={monthPct}
        unit="%"
        caption={tr.tracker.plannedCheckins
          .replace('{done}', String(totalCompleted))
          .replace('{planned}', String(plannedCheckins))}
        icon={<TrendingUp size={16} />}
        highlight
      />

      <StatCard
        label={tr.tracker.streakDays}
        value={bestStreak}
        unit={getDaysUnit(bestStreak, language, true)}
        caption={tr.tracker.longestRunDesc}
        icon={<Trophy size={16} />}
      />

      <StatCard
        label={tr.tracker.avgCompletion}
        value={avgCompletionPct}
        unit="%"
        caption={tr.tracker.avgPerDay}
        icon={<Target size={16} />}
      />
    </section>
  );
}
