'use client';

import { useMemo, useId } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { useMounted } from '@/hooks/useMounted';
import { t } from '@/lib/i18n';
import Skeleton from '@/components/ui/Skeleton';

interface MonthlyPoint {
  day: string;
  percentage: number | null;
  fullLabel: string;
}

/**
 * Year-view Execution trend area chart for Analytics (Tracker panel handles Daily mode).
 * Uses null before first check-in month and for future months so zero cliffs never appear.
 */
export default function MonthlyAreaChart() {
  const mounted = useMounted();
  const gradId = useId();

  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const allCompletions = useHabitsStore((s) => s.allCompletions);
  const currentMonth = useHabitsStore((s) => s.currentMonth);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const year = currentMonth.getFullYear();
  const sourceCompletions = allCompletions.length > 0 ? allCompletions : completions;

  const annualChartData: MonthlyPoint[] = useMemo(() => {
    if (!mounted || habits.length === 0) return [];

    const now = new Date();
    const currentRealYear = now.getFullYear();
    const currentRealMonth = now.getMonth() + 1;

    const validDates = sourceCompletions
      .map((c) => c.completed_date)
      .filter(Boolean)
      .sort();

    if (validDates.length === 0) {
      return tr.shortMonths.map((mShort, idx) => ({
        day: mShort,
        percentage: null,
        fullLabel: `${tr.months[idx]} ${year}`,
      }));
    }

    const [earliestYear, earliestMonth] = validDates[0].split('-').map(Number);

    return tr.shortMonths.map((mShort, idx) => {
      const targetMonth = idx + 1;
      const monthPrefix = `${year}-${String(targetMonth).padStart(2, '0')}`;
      const isBeforeStart =
        year < earliestYear ||
        (year === earliestYear && targetMonth < earliestMonth);
      const isAfterNow =
        year > currentRealYear ||
        (year === currentRealYear && targetMonth > currentRealMonth);

      if (isBeforeStart || isAfterNow) {
        return {
          day: mShort,
          percentage: null,
          fullLabel: `${tr.months[idx]} ${year}`,
        };
      }

      const daysInTargetMonth = new Date(year, targetMonth, 0).getDate();
      const elapsedDays =
        year === currentRealYear && targetMonth === currentRealMonth
          ? Math.max(1, now.getDate())
          : daysInTargetMonth;

      const maxDatePrefix = `${year}-${String(targetMonth).padStart(2, '0')}-${String(elapsedDays).padStart(2, '0')}`;
      const monthCompletions = sourceCompletions.filter(
        (c) => c.completed_date.startsWith(monthPrefix) && c.completed_date <= maxDatePrefix,
      );

      const totalPossible = elapsedDays * habits.length;
      const pct =
        totalPossible > 0
          ? Math.min(100, Math.round((monthCompletions.length / totalPossible) * 100))
          : 0;

      return {
        day: mShort,
        percentage: pct,
        fullLabel: `${tr.months[idx]} ${year}`,
      };
    });
  }, [mounted, habits.length, tr.shortMonths, tr.months, year, sourceCompletions]);

  if (!mounted) {
    return <Skeleton height={190} />;
  }

  if (habits.length === 0) return null;

  return (
    <div style={{ height: '190px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={annualChartData}
          margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--electric)" stopOpacity={0.36} />
              <stop offset="95%" stopColor="var(--electric)" stopOpacity={0} />
            </linearGradient>
          </defs>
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
            interval={0}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            width={44}
            axisLine={false}
            tickLine={false}
            tick={{
              fontSize: 12,
              fill: 'var(--muted)',
              fontFamily: 'var(--font-display)',
            }}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--panel)',
              border: '1px solid var(--line-strong)',
              borderRadius: 0,
              fontSize: 12,
              color: 'var(--text)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            }}
            formatter={(value) => [
              value !== null && value !== undefined ? `${value}%` : '—',
              tr.tracker.progress,
            ]}
            labelFormatter={(label, payload) => {
              const first = payload?.[0] as { payload?: MonthlyPoint } | undefined;
              return first?.payload?.fullLabel ?? String(label ?? '');
            }}
          />
          <Area
            type="linear"
            dataKey="percentage"
            stroke="var(--electric)"
            strokeWidth={2.5}
            fill={`url(#${gradId})`}
            connectNulls={false}
            animationDuration={400}
            dot={{
              r: 4,
              fill: 'var(--electric-fill)',
              strokeWidth: 0,
            }}
            activeDot={{
              r: 5.5,
              fill: 'var(--core)',
              stroke: 'var(--electric)',
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
