'use client';

import { useMemo, useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { useMounted } from '@/hooks/useMounted';
import { t } from '@/lib/i18n';
import { formatDayMonth } from '@/lib/utils/dateLabels';
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  toDateString,
  isToday,
} from '@/lib/utils/dates';
import {
  calculateDailyCompletion,
  isHabitCompletedOnDate,
} from '@/lib/utils/calculations';
import Skeleton from '@/components/ui/Skeleton';

/**
 * Single-hue electric-blue daily completion bar chart with hover tooltip (no table chips or future bars).
 */
export default function DailyBarChart() {
  const mounted = useMounted();
  const [isMobile, setIsMobile] = useState(false);

  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const currentMonth = useHabitsStore((s) => s.currentMonth);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const chartData = useMemo(() => {
    if (!mounted) return [];
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start, end });
    const todayStr = toDateString(new Date());

    return days.map((day) => {
      const dateStr = toDateString(day);
      const isFuture = dateStr > todayStr;
      const completedCount = isFuture
        ? null
        : habits.filter((h) => isHabitCompletedOnDate(completions, h.id, dateStr))
            .length;
      const percentage =
        isFuture || completedCount === null
          ? null
          : calculateDailyCompletion(completedCount, habits.length);

      return {
        day: day.getDate(),
        percentage,
        completed: completedCount,
        isToday: isToday(day),
        isFuture,
      };
    });
  }, [mounted, habits, completions, currentMonth]);

  if (!mounted) {
    return <Skeleton height={190} />;
  }

  if (habits.length === 0) return null;

  const summaryDays = chartData.filter((d) => !d.isFuture);
  const totalDone = summaryDays.reduce((sum, d) => sum + (d.completed ?? 0), 0);
  const totalPossible = summaryDays.length * habits.length;
  const overallRate =
    totalPossible > 0 ? Math.min(100, Math.round((totalDone / totalPossible) * 100)) : 0;

  return (
    <>
      <div
        style={{ height: '190px' }}
        role="img"
        aria-label={`${tr.analytics.dailyCompletion}: ${overallRate}% (${tr.analytics.possibleCheckins
          .replace('{done}', String(totalDone))
          .replace('{possible}', String(totalPossible))})`}
      >
        <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          barSize={isMobile ? 6 : 10}
          margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 5"
            stroke="var(--line-strong)"
            strokeOpacity={0.65}
            vertical={false}
          />
          <XAxis
            dataKey="day"
            tick={{
              fontSize: 12,
              fill: 'var(--muted)',
              fontFamily: 'var(--font-display)',
            }}
            axisLine={false}
            tickLine={false}
            interval={isMobile ? 4 : 0}
          />
          <YAxis
            tick={{
              fontSize: 12,
              fill: 'var(--muted)',
              fontFamily: 'var(--font-display)',
            }}
            axisLine={false}
            tickLine={false}
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            width={44}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            cursor={{ fill: 'var(--glow-soft)' }}
            contentStyle={{
              background: 'var(--panel)',
              border: '1px solid var(--line-strong)',
              borderRadius: 0,
              fontSize: 12,
              color: 'var(--text)',
              boxShadow: '0 8px 24px var(--sticky-shadow)',
            }}
            formatter={(value) => [
              value !== null && value !== undefined ? `${value}%` : '—',
              tr.tracker.completed,
            ]}
            labelFormatter={(label) =>
              formatDayMonth(
                new Date(currentMonth.getFullYear(), currentMonth.getMonth(), Number(label)),
                language,
              )
            }
          />
          <Bar
            dataKey="percentage"
            minPointSize={0}
            radius={[0, 0, 0, 0]}
            animationDuration={400}
          >
            {chartData.map((entry, i) => {
              if (entry.percentage === null || entry.percentage === 0) {
                return <Cell key={`cell-${i}`} fill="transparent" />;
              }
              return (
                <Cell
                  key={`cell-${i}`}
                  fill={entry.isToday ? 'var(--electric)' : 'var(--electric-fill)'}
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
    <p className="sr-only">
      {`${tr.analytics.dailyCompletion} ${overallRate}%, ${tr.analytics.possibleCheckins
        .replace('{done}', String(totalDone))
        .replace('{possible}', String(totalPossible))}.`}
    </p>
  </>
  );
}
