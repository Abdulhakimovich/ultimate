'use client';

import { useMemo, useId, useState, useEffect } from 'react';
import { TrendingUp } from 'lucide-react';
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
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  toDateString,
} from '@/lib/utils/dates';
import {
  calculateDailyCompletion,
  isHabitCompletedOnDate,
} from '@/lib/utils/calculations';
import Segmented from '@/components/ui/Segmented';
import IconSquare from '@/components/ui/IconSquare';
import Skeleton from '@/components/ui/Skeleton';

interface TrendPoint {
  day: string;
  percentage: number | null;
  fullLabel: string;
}

/**
 * Execution trend area chart for Analytics supporting both
 * Monthly (Full Year) and Daily (Selected Month) modes.
 * Uses null for pre-start months and future dates so zero cliffs never appear.
 */
export default function MonthlyAreaChart() {
  const mounted = useMounted();
  const gradId = useId();
  const [viewMode, setViewMode] = useState<'monthly' | 'daily'>('monthly');
  const [isMobile, setIsMobile] = useState(false);

  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const allCompletions = useHabitsStore((s) => s.allCompletions);
  const currentMonth = useHabitsStore((s) => s.currentMonth);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const year = currentMonth.getFullYear();
  const monthIdx = currentMonth.getMonth();
  const monthLabel = `${tr.months[monthIdx]} ${year}`;
  const sourceCompletions =
    allCompletions.length > 0 ? allCompletions : completions;

  const dailyChartData: TrendPoint[] = useMemo(() => {
    if (!mounted || habits.length === 0) return [];

    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start, end });
    const todayStr = toDateString(new Date());

    return days.map((day) => {
      const dateStr = toDateString(day);
      const isFuture = dateStr > todayStr;
      const completedCount = isFuture
        ? null
        : habits.filter((h) =>
            isHabitCompletedOnDate(sourceCompletions, h.id, dateStr),
          ).length;

      const percentage =
        isFuture || completedCount === null
          ? null
          : calculateDailyCompletion(completedCount, habits.length);

      return {
        day: String(day.getDate()),
        percentage,
        fullLabel: `${day.getDate()} ${tr.months[monthIdx]} ${year}`,
      };
    });
  }, [mounted, habits, sourceCompletions, currentMonth, tr.months, monthIdx, year]);

  const annualChartData: TrendPoint[] = useMemo(() => {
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
        (c) =>
          c.completed_date.startsWith(monthPrefix) &&
          c.completed_date <= maxDatePrefix,
      );

      const totalPossible = elapsedDays * habits.length;
      const pct =
        totalPossible > 0
          ? Math.min(
              100,
              Math.round((monthCompletions.length / totalPossible) * 100),
            )
          : 0;

      return {
        day: mShort,
        percentage: pct,
        fullLabel: `${tr.months[idx]} ${year}`,
      };
    });
  }, [mounted, habits.length, tr.shortMonths, tr.months, year, sourceCompletions]);

  if (!mounted) {
    return <Skeleton height={236} />;
  }

  if (habits.length === 0) return null;

  const activeData = viewMode === 'daily' ? dailyChartData : annualChartData;
  const xInterval =
    viewMode === 'daily' ? (isMobile ? 4 : 0) : isMobile ? 1 : 0;

  return (
    <div className="space-y-4">
      {/* Header + Daily / Monthly Toggle */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <IconSquare size="sm">
            <TrendingUp size={15} />
          </IconSquare>
          <div>
            <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
              {tr.analytics.executionTrend}
            </h2>
            <p className="text-xs text-[var(--text-2)] mt-0.5">
              {viewMode === 'daily'
                ? monthLabel
                : `${tr.analytics.entirePeriod} · ${year}`}
            </p>
          </div>
        </div>

        <Segmented
          size="sm"
          value={viewMode}
          onChange={setViewMode}
          ariaLabel={tr.analytics.executionTrend}
          className="max-w-full flex-wrap sm:flex-nowrap"
          options={[
            { value: 'daily', label: tr.analytics.dailyView },
            { value: 'monthly', label: tr.analytics.allMonths },
          ]}
        />
      </div>

      <div style={{ height: '190px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={activeData}
            margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--electric)"
                  stopOpacity={0.36}
                />
                <stop
                  offset="95%"
                  stopColor="var(--electric)"
                  stopOpacity={0}
                />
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
              interval={xInterval}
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
                boxShadow: '0 8px 24px var(--sticky-shadow)',
              }}
              formatter={(value) => [
                value !== null && value !== undefined ? `${value}%` : '—',
                tr.tracker.progress,
              ]}
              labelFormatter={(label, payload) => {
                const first = payload?.[0] as
                  | { payload?: TrendPoint }
                  | undefined;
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
                r: viewMode === 'monthly' ? 4 : 2.5,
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
    </div>
  );
}
