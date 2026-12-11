'use client';

import { useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Flame,
  Award,
  CheckCircle2,
  Calendar as CalendarIcon,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { useMounted } from '@/hooks/useMounted';
import { t } from '@/lib/i18n';
import {
  computeStreaks,
  diffDaysInclusive,
  getTrackingStartDate,
} from '@/lib/stats';
import { getHabitDisplayName } from '@/lib/utils/habitDisplay';
import { getDaysUnit, formatDays } from '@/lib/utils/plural';
import { toDateString } from '@/lib/utils/dates';
import DailyBarChart from '@/components/analytics/DailyBarChart';
import MonthlyAreaChart from '@/components/analytics/MonthlyAreaChart';
import WeeklyPlannerIndicator from '@/components/analytics/WeeklyPlannerIndicator';
import HeatmapCalendar from '@/components/ui/HeatmapCalendar';
import PageHeader from '@/components/ui/PageHeader';
import HudPanel from '@/components/ui/HudPanel';
import StatCard from '@/components/ui/StatCard';
import Tag from '@/components/ui/Tag';
import IconSquare from '@/components/ui/IconSquare';
import EmptyState from '@/components/ui/EmptyState';
import HabitIcon from '@/components/ui/HabitIcon';
import Skeleton from '@/components/ui/Skeleton';

/**
 * Analytics & Insights page:
 * - Accurate streaks from computeStreaks (no fake hardcoded minimums)
 * - 4 clean KPI StatCards
 * - 53-week HeatmapCalendar
 * - WeeklyPlannerIndicator
 * - DailyBarChart + Separate Monthly, Yearly & Whole-Time line graphs
 * - Flat Strongest / Needs Attention ranked bars (no red shame states)
 * - Data-driven Insights only
 */
export default function AnalyticsPage() {
  const currentMonth = useHabitsStore((s) => s.currentMonth);
  const navigateMonth = useHabitsStore((s) => s.navigateMonth);
  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const allCompletions = useHabitsStore((s) => s.allCompletions);
  const loadHabits = useHabitsStore((s) => s.loadHabits);
  const loadCompletions = useHabitsStore((s) => s.loadCompletions);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);
  const mounted = useMounted();

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  useEffect(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth() + 1;
    loadCompletions(year, month);
  }, [currentMonth, loadCompletions]);

  const stats = useMemo(() => {
    const history = allCompletions.length > 0 ? allCompletions : completions;
    if (!mounted || habits.length === 0) {
      return {
        currentStreak: 0,
        bestStreak: 0,
        completionRate: 0,
        totalCheckins: 0,
        monthlyProgress: { pct: 0, done: 0, possible: 0, elapsedDays: 0 },
        yearlyProgress: { pct: 0, done: 0, possible: 0, elapsedDays: 0 },
        allTimeProgress: { pct: 0, done: 0, possible: 0, elapsedDays: 0, activeDays: 0 },
        topHabits: [],
        weakHabits: [],
        bestWeekdayIndex: null as number | null,
        bestWeekdayCount: 0,
        totalHistoryCount: 0,
      };
    }

    const activeHabitIds = new Set(habits.map((h) => h.id));
    const activeHistory = history.filter((c) => activeHabitIds.has(c.habit_id));

    const { currentStreak, bestStreak } = computeStreaks(activeHistory);
    const totalCheckins = activeHistory.length;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayStr = toDateString(todayStart);
    const trackingStartDate = getTrackingStartDate(
      activeHistory,
      habits,
      todayStart,
    );

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const isFutureMonth =
      year > now.getFullYear() ||
      (year === now.getFullYear() && month > now.getMonth());
    const isCurrentMonth =
      year === now.getFullYear() && month === now.getMonth();
    const elapsedDays = isFutureMonth
      ? 0
      : isCurrentMonth
        ? Math.max(1, now.getDate())
        : daysInMonth;

    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const maxDateStr = `${monthPrefix}-${String(elapsedDays).padStart(2, '0')}`;

    const monthCompletions = activeHistory.filter(
      (c) =>
        c.completed_date.startsWith(monthPrefix) &&
        (elapsedDays > 0 ? c.completed_date <= maxDateStr : false),
    );
    const totalPossible = habits.length * elapsedDays;
    const completionRate =
      totalPossible > 0
        ? Math.min(100, Math.round((monthCompletions.length / totalPossible) * 100))
        : 0;

    // Yearly progress figure for selected year
    const isFutureYear = year > now.getFullYear();
    const yearStart = new Date(year, 0, 1);
    const yearEnd =
      year < now.getFullYear() ? new Date(year, 11, 31) : todayStart;
    const yearEndStr = toDateString(yearEnd);
    const yearPrefix = `${year}-`;
    const yearCompletions = isFutureYear
      ? []
      : activeHistory.filter(
          (c) =>
            c.completed_date.startsWith(yearPrefix) &&
            c.completed_date <= yearEndStr,
        );
    const elapsedYearDays =
      isFutureYear || trackingStartDate > yearEnd
        ? 0
        : diffDaysInclusive(
            trackingStartDate > yearStart ? trackingStartDate : yearStart,
            yearEnd,
          );
    const yearPossible = habits.length * elapsedYearDays;
    const yearPct =
      yearPossible > 0
        ? Math.min(100, Math.round((yearCompletions.length / yearPossible) * 100))
        : 0;

    // Whole-time progress figure across all tracked history up to today
    const allTimeCompletions = activeHistory.filter(
      (c) => c.completed_date <= todayStr,
    );
    const effectiveAllStart =
      trackingStartDate <= todayStart ? trackingStartDate : todayStart;
    const allTimeDays = diffDaysInclusive(effectiveAllStart, todayStart);
    const allTimePossible = habits.length * allTimeDays;
    const allTimePct =
      allTimePossible > 0
        ? Math.min(100, Math.round((allTimeCompletions.length / allTimePossible) * 100))
        : 0;
    const allTimeActiveDays = new Set(
      allTimeCompletions.map((c) => c.completed_date),
    ).size;

    // Ranked habit rates for selected month (against elapsed days)
    const denominator = Math.max(1, elapsedDays);
    const habitStats = habits.map((h) => {
      const count = monthCompletions.filter((c) => c.habit_id === h.id).length;
      const rate = elapsedDays > 0 ? Math.min(100, Math.round((count / denominator) * 100)) : 0;
      return { ...h, count, rate };
    });

    habitStats.sort((a, b) => b.rate - a.rate || b.count - a.count);
    const topHabits = habitStats.slice(0, 3);
    const weakHabits = [...habitStats]
      .reverse()
      .filter((h) => h.rate < 60 && !topHabits.some((tItem) => tItem.id === h.id))
      .slice(0, 3);

    // Best weekday computed directly from real completion history (Mon=0..Sun=6)
    const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
    for (const c of activeHistory) {
      const parts = c.completed_date.split('-').map(Number);
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        const dow = (d.getDay() + 6) % 7;
        weekdayCounts[dow]++;
      }
    }
    const maxWeekdayVal = Math.max(...weekdayCounts);
    const bestWeekdayIndex =
      maxWeekdayVal > 0 ? weekdayCounts.indexOf(maxWeekdayVal) : null;

    return {
      currentStreak,
      bestStreak,
      completionRate,
      totalCheckins,
      monthlyProgress: {
        pct: completionRate,
        done: monthCompletions.length,
        possible: totalPossible,
        elapsedDays,
      },
      yearlyProgress: {
        pct: yearPct,
        done: yearCompletions.length,
        possible: yearPossible,
        elapsedDays: elapsedYearDays,
      },
      allTimeProgress: {
        pct: allTimePct,
        done: allTimeCompletions.length,
        possible: allTimePossible,
        elapsedDays: allTimeDays,
        activeDays: allTimeActiveDays,
      },
      topHabits,
      weakHabits,
      bestWeekdayIndex,
      bestWeekdayCount: maxWeekdayVal,
      totalHistoryCount: activeHistory.length,
    };
  }, [mounted, habits, completions, allCompletions, currentMonth]);

  const monthLabel = `${tr.months[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`;

  if (!mounted) {
    return (
      <div className="space-y-5">
        <Skeleton height={84} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton height={124} />
          <Skeleton height={124} />
          <Skeleton height={124} />
          <Skeleton height={124} />
        </div>
        <Skeleton height={220} />
      </div>
    );
  }

  if (habits.length === 0 || stats.totalHistoryCount === 0) {
    return (
      <div className="py-10">
        <EmptyState
          icon={<BarChart3 size={22} />}
          title={tr.analytics.emptyAnalytics}
          description={tr.analytics.emptyAnalyticsDesc}
          actionLabel={tr.analytics.openTracker}
          actionHref="/tracker"
        />
      </div>
    );
  }

  const hasEnoughInsights = stats.totalHistoryCount >= 3;

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Month Navigator */}
      <PageHeader
        title={tr.analytics.title}
        subtitle={tr.analytics.subtitle}
        icon={<TrendingUp size={18} />}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigateMonth('prev')}
            className="flex min-w-[40px] min-h-[40px] items-center justify-center border border-[var(--line-strong)] bg-[var(--raised)] text-[var(--text)] hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] transition-colors cursor-pointer"
            aria-label={tr.tracker.prevMonth}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-[144px] px-3 py-2 border border-[var(--line)] bg-[var(--raised)] font-display text-xs font-bold uppercase tracking-[0.1em] text-center text-[var(--text)]">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => navigateMonth('next')}
            className="flex min-w-[40px] min-h-[40px] items-center justify-center border border-[var(--line-strong)] bg-[var(--raised)] text-[var(--text)] hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] transition-colors cursor-pointer"
            aria-label={tr.tracker.nextMonth}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </PageHeader>

      {/* 1. Four KPI StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={tr.analytics.currentStreak}
          value={stats.currentStreak}
          unit={getDaysUnit(stats.currentStreak, language, true)}
          caption={tr.analytics.currentStreakCaption}
          icon={<Flame size={16} className="animate-flame" />}
          highlight
        />
        <StatCard
          label={tr.analytics.bestStreak}
          value={stats.bestStreak}
          unit={getDaysUnit(stats.bestStreak, language, true)}
          caption={tr.analytics.bestStreakCaption}
          icon={<Award size={16} />}
        />
        <StatCard
          label={tr.analytics.completionRate}
          value={`${stats.completionRate}%`}
          caption={`${tr.analytics.completionRateCaption} · ${monthLabel}`}
          icon={<CheckCircle2 size={16} />}
        />
        <StatCard
          label={tr.analytics.totalCheckins}
          value={stats.totalCheckins}
          caption={`${tr.analytics.totalCheckinsCaption} · ${stats.allTimeProgress.activeDays} ${tr.analytics.activeDaysLabel}`}
          icon={<TrendingUp size={16} />}
        />
      </div>

      {/* 2. Consistency Heatmap */}
      <HeatmapCalendar />

      {/* 3. Daily Completion Bar Chart (matching same header pattern & height) */}
      <HudPanel className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <IconSquare size="sm">
              <BarChart3 size={15} />
            </IconSquare>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
                  {tr.analytics.dailyCompletion}
                </h2>
                <Tag variant="electric">{monthLabel}</Tag>
              </div>
              <p className="text-xs text-[var(--text-2)] mt-0.5">
                {tr.analytics.watchProgress}
              </p>
            </div>
          </div>

          <div className="flex items-baseline gap-2.5 shrink-0">
            <span className="font-display text-2xl font-bold tabular-nums leading-none text-[var(--electric-text)]">
              {stats.monthlyProgress.pct}%
            </span>
            <span className="font-display text-xs font-semibold tabular-nums text-[var(--text-2)]">
              {stats.monthlyProgress.done} / {stats.monthlyProgress.possible} {tr.analytics.checkinsLabel}
            </span>
          </div>
        </div>
        <DailyBarChart />
      </HudPanel>

      {/* 4. Three Separate Progress Line Graphs: Monthly, Yearly & Whole-Time */}
      <section aria-label={tr.analytics.progressBreakdownTitle} className="space-y-5">
        <HudPanel className="p-5 sm:p-6">
          <MonthlyAreaChart
            period="monthly"
            summaryPct={stats.monthlyProgress.pct}
            summaryDone={stats.monthlyProgress.done}
            summaryPossible={stats.monthlyProgress.possible}
            elapsedDays={stats.monthlyProgress.elapsedDays}
          />
        </HudPanel>

        <HudPanel className="p-5 sm:p-6">
          <MonthlyAreaChart
            period="yearly"
            summaryPct={stats.yearlyProgress.pct}
            summaryDone={stats.yearlyProgress.done}
            summaryPossible={stats.yearlyProgress.possible}
            elapsedDays={stats.yearlyProgress.elapsedDays}
          />
        </HudPanel>

        <HudPanel className="p-5 sm:p-6">
          <MonthlyAreaChart
            period="allTime"
            summaryPct={stats.allTimeProgress.pct}
            summaryDone={stats.allTimeProgress.done}
            summaryPossible={stats.allTimeProgress.possible}
            elapsedDays={stats.allTimeProgress.elapsedDays}
            activeDays={stats.allTimeProgress.activeDays}
          />
        </HudPanel>
      </section>

      {/* 5 & 6. Bottom Split: Strongest / Needs Attention + Real-Data Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Flat Ranked Habit Bars */}
        <HudPanel className="p-5 sm:p-6 space-y-5">
          <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
            {tr.analytics.topHabits}
          </h2>

          <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
            {stats.topHabits.map((h, idx) => {
              const name = getHabitDisplayName(h, language);
              return (
                <div key={h.id} className="py-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-display text-xs font-bold tabular-nums text-[var(--electric-text)] w-5 shrink-0">
                        #{idx + 1}
                      </span>
                      <HabitIcon
                        icon={h.icon}
                        size={15}
                        className="shrink-0 text-[var(--electric-text)]"
                      />
                      <span
                        className="text-sm font-medium text-[var(--text)] truncate"
                        title={name}
                      >
                        {name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-[var(--muted)] tabular-nums">
                        {formatDays(h.count, language)}
                      </span>
                      <span className="font-display text-sm font-bold tabular-nums text-[var(--electric-text)] min-w-[40px] text-right">
                        {h.rate}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-1 bg-[var(--off)]">
                    <div
                      className="h-full bg-[var(--electric-fill)] transition-[width] duration-300"
                      style={{
                        width: `${h.rate}%`,
                        boxShadow: h.rate > 0 ? '0 0 8px var(--glow-soft)' : 'none',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {stats.weakHabits.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <h3 className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                {tr.analytics.needsAttention}
              </h3>
              <div className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                {stats.weakHabits.map((h) => {
                  const name = getHabitDisplayName(h, language);
                  return (
                    <div key={h.id} className="py-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <HabitIcon
                            icon={h.icon}
                            size={14}
                            className="shrink-0 text-[var(--text-2)]"
                          />
                          <span
                            className="text-sm text-[var(--text-2)] truncate"
                            title={name}
                          >
                            {name}
                          </span>
                        </div>
                        <span className="font-display text-xs font-semibold tabular-nums text-[var(--text-2)]">
                          {h.rate}%
                        </span>
                      </div>
                      <div className="w-full h-1 bg-[var(--off)]">
                        <div
                          className="h-full bg-[var(--electric)] opacity-45 transition-[width] duration-300"
                          style={{ width: `${h.rate}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </HudPanel>

        {/* Real-Data Insights Only */}
        <HudPanel className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <IconSquare size="sm">
              <Sparkles size={15} />
            </IconSquare>
            <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
              {tr.analytics.insightsTitle}
            </h2>
          </div>

          {!hasEnoughInsights ? (
            <div className="p-5 border border-[var(--line)] bg-[var(--raised)] text-sm text-[var(--text-2)] leading-relaxed">
              {tr.analytics.insightNeedMore}
            </div>
          ) : (
            <div className="space-y-3">
              {stats.bestWeekdayIndex !== null && (
                <div className="p-4 border border-[var(--line)] bg-[var(--raised)] flex items-start gap-3">
                  <IconSquare size="sm">
                    <CalendarIcon size={14} />
                  </IconSquare>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[var(--text)]">
                      {tr.analytics.insightBestWeekday}:{' '}
                      <span className="text-[var(--electric-text)]">
                        {tr.tracker.weekdaysFull[stats.bestWeekdayIndex]}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--text-2)]">
                      {tr.analytics.insightBestWeekdayDesc} ({stats.bestWeekdayCount})
                    </p>
                  </div>
                </div>
              )}

              {stats.topHabits.length > 0 && (
                <div className="p-4 border border-[var(--line)] bg-[var(--raised)] flex items-start gap-3">
                  <IconSquare size="sm">
                    <Award size={14} />
                  </IconSquare>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[var(--text)]">
                      {tr.analytics.insightTopHabit}:{' '}
                      <span className="text-[var(--electric-text)]">
                        {getHabitDisplayName(stats.topHabits[0], language)} (
                        {stats.topHabits[0].rate}%)
                      </span>
                    </p>
                    <p className="text-xs text-[var(--text-2)]">
                      {formatDays(stats.topHabits[0].count, language)} · {monthLabel}
                    </p>
                  </div>
                </div>
              )}

              <div className="p-4 border border-[var(--line)] bg-[var(--raised)] flex items-start gap-3">
                <IconSquare size="sm">
                  <Flame size={14} />
                </IconSquare>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {stats.currentStreak > 0
                      ? `${tr.analytics.currentStreak}: ${formatDays(stats.currentStreak, language)}`
                      : tr.analytics.insightRestart}
                  </p>
                  <p className="text-xs text-[var(--text-2)]">
                    {stats.currentStreak > 0
                      ? `${tr.analytics.bestStreak}: ${formatDays(stats.bestStreak, language)}`
                      : tr.tracker.neverMissTwiceBold}
                  </p>
                </div>
              </div>
            </div>
          )}
        </HudPanel>
      </div>

      {/* Weekly Planner Summary */}
      <WeeklyPlannerIndicator />
    </div>
  );
}
