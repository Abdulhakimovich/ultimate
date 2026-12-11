'use client';

import { useMemo, useId, useState, useEffect } from 'react';
import { TrendingUp, Calendar as CalendarIcon, CheckCircle2 } from 'lucide-react';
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
import { getTrackingStartDate } from '@/lib/stats';
import { formatDays } from '@/lib/utils/plural';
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
import IconSquare from '@/components/ui/IconSquare';
import Tag from '@/components/ui/Tag';
import Skeleton from '@/components/ui/Skeleton';

export type ChartPeriod = 'monthly' | 'yearly' | 'allTime';

interface TrendPoint {
  day: string;
  percentage: number | null;
  fullLabel: string;
}

export interface MonthlyAreaChartProps {
  /** Period to plot in this dedicated line graph panel. */
  period?: ChartPeriod;
  /** Optional summary stats for the panel header badge & caption. */
  summaryPct?: number;
  summaryDone?: number;
  summaryPossible?: number;
  elapsedDays?: number;
  activeDays?: number;
}

function computeMonthCompletionPct(
  year: number,
  month1Based: number,
  elapsedInMonth: number,
  activeHistory: { completed_date: string }[],
  habitCount: number,
): number {
  if (habitCount <= 0 || elapsedInMonth <= 0) return 0;
  const monthPrefix = `${year}-${String(month1Based).padStart(2, '0')}`;
  const maxDatePrefix = `${monthPrefix}-${String(elapsedInMonth).padStart(2, '0')}`;
  let done = 0;
  for (const c of activeHistory) {
    if (
      c.completed_date.startsWith(monthPrefix) &&
      c.completed_date <= maxDatePrefix
    ) {
      done++;
    }
  }
  const totalPossible = elapsedInMonth * habitCount;
  return totalPossible > 0
    ? Math.min(100, Math.round((done / totalPossible) * 100))
    : 0;
}

interface DotRenderProps {
  cx?: number;
  cy?: number;
  index?: number;
  payload?: TrendPoint;
}

function renderSquareDot(sizePx: number) {
  return function SquareDot(props: DotRenderProps) {
    const { cx, cy, index, payload } = props;
    if (
      cx === undefined ||
      cy === undefined ||
      payload?.percentage === null ||
      payload?.percentage === undefined
    ) {
      return <g key={`empty-${index ?? 0}`} />;
    }
    const half = sizePx / 2;
    return (
      <rect
        key={`dot-${index ?? 0}`}
        x={cx - half}
        y={cy - half}
        width={sizePx}
        height={sizePx}
        fill="var(--electric-fill)"
      />
    );
  };
}

function renderSquareActiveDot(props: DotRenderProps) {
  const { cx, cy, index, payload } = props;
  if (
    cx === undefined ||
    cy === undefined ||
    payload?.percentage === null ||
    payload?.percentage === undefined
  ) {
    return <g key={`empty-active-${index ?? 0}`} />;
  }
  const sizePx = 10;
  const half = sizePx / 2;
  return (
    <rect
      key={`active-dot-${index ?? 0}`}
      x={cx - half}
      y={cy - half}
      width={sizePx}
      height={sizePx}
      fill="var(--ring-tip)"
      stroke="var(--electric-deep)"
      strokeWidth={2}
    />
  );
}

/**
 * Reusable Electric Blue line/area graph for Analytics.
 * Supports separate 'monthly' (daily in selected month), 'yearly' (Jan-Dec of selected year),
 * and 'allTime' (entire tracked history up to today) graphs.
 * Plots null for pre-start and future dates so zero-cliffs never appear.
 */
export default function MonthlyAreaChart({
  period = 'monthly',
  summaryPct,
  summaryDone,
  summaryPossible,
  elapsedDays,
  activeDays,
}: MonthlyAreaChartProps) {
  const mounted = useMounted();
  const gradId = useId();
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

  const activeHistory = useMemo(() => {
    const raw = allCompletions.length > 0 ? allCompletions : completions;
    const ids = new Set(habits.map((h) => h.id));
    return raw.filter((c) => ids.has(c.habit_id));
  }, [allCompletions, completions, habits]);

  // Earliest tracked date across completions and habit creation dates (capped at today)
  const trackingStart = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startDate = getTrackingStartDate(activeHistory, habits, todayStart);
    return {
      date: startDate,
      year: startDate.getFullYear(),
      month: startDate.getMonth() + 1,
    };
  }, [activeHistory, habits]);

  const dailyChartData: TrendPoint[] = useMemo(() => {
    if (!mounted || habits.length === 0 || period !== 'monthly') return [];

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
            isHabitCompletedOnDate(activeHistory, h.id, dateStr),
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
  }, [mounted, habits, activeHistory, currentMonth, tr.months, monthIdx, year, period]);

  const yearlyChartData: TrendPoint[] = useMemo(() => {
    if (!mounted || habits.length === 0 || period !== 'yearly') return [];

    const now = new Date();
    const currentRealYear = now.getFullYear();
    const currentRealMonth = now.getMonth() + 1;

    return tr.shortMonths.map((mShort, idx) => {
      const targetMonth = idx + 1;
      const isBeforeStart =
        year < trackingStart.year ||
        (year === trackingStart.year && targetMonth < trackingStart.month);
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
      const elapsedInMonth =
        year === currentRealYear && targetMonth === currentRealMonth
          ? Math.max(1, now.getDate())
          : daysInTargetMonth;

      return {
        day: mShort,
        percentage: computeMonthCompletionPct(
          year,
          targetMonth,
          elapsedInMonth,
          activeHistory,
          habits.length,
        ),
        fullLabel: `${tr.months[idx]} ${year}`,
      };
    });
  }, [mounted, habits.length, tr, year, trackingStart, activeHistory, period]);

  const allTimeChartData: TrendPoint[] = useMemo(() => {
    if (!mounted || habits.length === 0 || period !== 'allTime') return [];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const currentRealYear = now.getFullYear();
    const currentRealMonth = now.getMonth() + 1;

    // Build month list from trackingStart (year, month) through today's month
    const monthSpan: Array<{ y: number; m: number }> = [];
    let cursorY = trackingStart.year;
    let cursorM = trackingStart.month;
    while (
      cursorY < currentRealYear ||
      (cursorY === currentRealYear && cursorM <= currentRealMonth)
    ) {
      monthSpan.push({ y: cursorY, m: cursorM });
      cursorM++;
      if (cursorM > 12) {
        cursorM = 1;
        cursorY++;
      }
    }

    // Within a single starting month, plot day-by-day from trackingStart.date to today
    if (monthSpan.length <= 1) {
      const days = eachDayOfInterval({
        start: trackingStart.date <= todayStart ? trackingStart.date : todayStart,
        end: todayStart,
      });
      return days.map((d) => {
        const dateStr = toDateString(d);
        const doneCount = habits.filter((h) =>
          isHabitCompletedOnDate(activeHistory, h.id, dateStr),
        ).length;
        const mShort = tr.shortMonths[d.getMonth()];
        return {
          day: `${d.getDate()} ${mShort}`,
          percentage: calculateDailyCompletion(doneCount, habits.length),
          fullLabel: `${d.getDate()} ${tr.months[d.getMonth()]} ${d.getFullYear()}`,
        };
      });
    }

    // Across 2+ months / multiple years, plot every calendar month cleanly
    const multiYear = monthSpan.some((item) => item.y !== currentRealYear);
    return monthSpan.map(({ y, m }) => {
      const idx = m - 1;
      const daysInTargetMonth = new Date(y, m, 0).getDate();
      const elapsedInMonth =
        y === currentRealYear && m === currentRealMonth
          ? Math.max(1, now.getDate())
          : daysInTargetMonth;
      const label = multiYear
        ? `${tr.shortMonths[idx]} '${String(y).slice(2)}`
        : tr.shortMonths[idx];
      return {
        day: label,
        percentage: computeMonthCompletionPct(
          y,
          m,
          elapsedInMonth,
          activeHistory,
          habits.length,
        ),
        fullLabel: `${tr.months[idx]} ${y}`,
      };
    });
  }, [mounted, habits, trackingStart, activeHistory, tr, period]);

  if (!mounted) {
    return <Skeleton height={236} />;
  }

  if (habits.length === 0) return null;

  const activeData =
    period === 'monthly'
      ? dailyChartData
      : period === 'yearly'
        ? yearlyChartData
        : allTimeChartData;

  const xInterval = (() => {
    if (period === 'monthly') return isMobile ? 4 : 0;
    if (period === 'yearly') return isMobile ? 1 : 0;
    const targetTicks = isMobile ? 5 : 12;
    return activeData.length > targetTicks
      ? Math.max(1, Math.floor(activeData.length / targetTicks))
      : 0;
  })();

  const headerMeta = (() => {
    if (period === 'monthly') {
      return {
        title: tr.analytics.monthlyProgress,
        subtitle: tr.analytics.monthlyGraphDesc,
        tag: monthLabel,
        tagVariant: 'electric' as const,
        icon: <CalendarIcon size={15} />,
        footerDetail:
          elapsedDays !== undefined
            ? elapsedDays > 0
              ? `${formatDays(elapsedDays, language)} · ${monthLabel}`
              : tr.analytics.noDataPeriod
            : monthLabel,
      };
    }
    if (period === 'yearly') {
      return {
        title: tr.analytics.yearlyProgress,
        subtitle: tr.analytics.yearlyGraphDesc,
        tag: String(year),
        tagVariant: 'muted' as const,
        icon: <TrendingUp size={15} />,
        footerDetail:
          elapsedDays !== undefined
            ? elapsedDays > 0
              ? `${formatDays(elapsedDays, language)} · ${year}`
              : tr.analytics.noDataPeriod
            : String(year),
      };
    }
    return {
      title: tr.analytics.allTimeProgress,
      subtitle: tr.analytics.allTimeGraphDesc,
      tag: tr.analytics.entirePeriod,
      tagVariant: 'muted' as const,
      icon: <CheckCircle2 size={15} />,
      footerDetail:
        elapsedDays !== undefined && activeDays !== undefined
          ? elapsedDays > 0
            ? `${formatDays(elapsedDays, language)} · ${activeDays} ${tr.analytics.activeDaysLabel}`
            : tr.analytics.noDataPeriod
          : tr.analytics.entirePeriod,
    };
  })();

  return (
    <div className="space-y-4">
      {/* Header + Separate Figure Summary */}
      <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <IconSquare size="sm">{headerMeta.icon}</IconSquare>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
                {headerMeta.title}
              </h2>
              <Tag variant={headerMeta.tagVariant}>{headerMeta.tag}</Tag>
            </div>
            <p className="text-xs text-[var(--text-2)] mt-0.5">
              {headerMeta.subtitle}
            </p>
          </div>
        </div>

        {summaryPct !== undefined && (
          <div className="flex items-baseline gap-2.5 shrink-0">
            <span className="font-display text-2xl font-bold tabular-nums leading-none text-[var(--electric-text)]">
              {summaryPct}%
            </span>
            {summaryDone !== undefined && summaryPossible !== undefined && (
              <span className="font-display text-xs font-semibold tabular-nums text-[var(--text-2)]">
                {summaryDone} / {summaryPossible} {tr.analytics.checkinsLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Line Graph */}
      <div
        style={{ height: '190px' }}
        role="img"
        aria-label={`${headerMeta.title}: ${summaryPct ?? 0}% (${headerMeta.footerDetail})`}
      >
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
                  stopOpacity={0.32}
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
              dot={renderSquareDot(period === 'monthly' ? 5 : 7)}
              activeDot={renderSquareActiveDot}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Visually hidden rich summary + concise footer caption */}
      <p className="sr-only">
        {summaryPct !== undefined && summaryDone !== undefined && summaryPossible !== undefined
          ? `${headerMeta.title} ${summaryPct}%, ${summaryDone} ${tr.tracker.of} ${summaryPossible} ${tr.analytics.possibleCheckins}.`
          : `${headerMeta.title}: ${headerMeta.footerDetail}.`}
      </p>
      <p className="text-xs text-[var(--muted)] tabular-nums">
        {headerMeta.footerDetail}
      </p>
    </div>
  );
}
