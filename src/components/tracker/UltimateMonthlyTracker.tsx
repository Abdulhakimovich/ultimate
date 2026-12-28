'use client';

import { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Flame,
  ChevronUp,
  ChevronDown,
  Edit2,
  Trash2,
  Check,
  MoreHorizontal,
  CheckSquare,
} from 'lucide-react';
import { useMounted } from '@/hooks/useMounted';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import {
  toDateString,
  isToday,
  formatDotDate,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
} from '@/lib/utils/dates';
import {
  isHabitCompletedOnDate,
  countCompletionsInRange,
  calculateHabitProgress,
  calculateAverageProgress,
  calculateDailyCompletion,
} from '@/lib/utils/calculations';
import type { Habit } from '@/lib/types';
import { getHabitDisplayName } from '@/lib/utils/habitDisplay';
import { formatDays } from '@/lib/utils/plural';
import { useToast } from '@/hooks/useToast';
import HudPanel from '@/components/ui/HudPanel';
import Button from '@/components/ui/Button';
import Tag from '@/components/ui/Tag';
import IconSquare from '@/components/ui/IconSquare';
import Segmented from '@/components/ui/Segmented';
import Skeleton from '@/components/ui/Skeleton';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import HabitCell from '@/components/ui/HabitCell';
import HabitIcon from '@/components/ui/HabitIcon';
import MilestoneCelebrationModal, {
  type MilestoneInfo,
} from '@/components/ui/MilestoneCelebrationModal';
import AddHabitModal from './AddHabitModal';
import TodayHero from './TodayHero';
import MonthStatsCards from './MonthStatsCards';
import TodayView from './TodayView';
import ExecutionTrendPanel from './ExecutionTrendPanel';

function getDayOfWeek(date: Date): number {
  return (date.getDay() + 6) % 7; // Mon=0 ... Sun=6
}

/**
 * Main Tracker view:
 * - Desktop: TodayHero + MonthStatsCards + Habits Grid Matrix + integrated ExecutionTrendPanel.
 * - Phone (<768px): Defaults to compact TodayView with toggle to scrollable Full Month table.
 */
export default function UltimateMonthlyTracker() {
  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const allCompletions = useHabitsStore((s) => s.allCompletions);
  const currentMonth = useHabitsStore((s) => s.currentMonth);
  const monthlyGoal = useHabitsStore((s) => s.monthlyGoal);
  const isLoading = useHabitsStore((s) => s.isLoading);
  const loadHabits = useHabitsStore((s) => s.loadHabits);
  const loadCompletions = useHabitsStore((s) => s.loadCompletions);
  const loadMonthlyGoal = useHabitsStore((s) => s.loadMonthlyGoal);
  const toggleCompletion = useHabitsStore((s) => s.toggleCompletion);
  const navigateMonth = useHabitsStore((s) => s.navigateMonth);
  const setCurrentMonth = useHabitsStore((s) => s.setCurrentMonth);
  const addHabit = useHabitsStore((s) => s.addHabit);
  const updateHabit = useHabitsStore((s) => s.updateHabit);
  const deleteHabit = useHabitsStore((s) => s.deleteHabit);
  const reorderHabits = useHabitsStore((s) => s.reorderHabits);
  const setHabitTarget = useHabitsStore((s) => s.setHabitTarget);

  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const [showModal, setShowModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [habitToDelete, setHabitToDelete] = useState<Habit | null>(null);
  const [mobileView, setMobileView] = useState<'today' | 'grid'>('today');
  const [mobileMenuHabitId, setMobileMenuHabitId] = useState<string | null>(null);
  const [activeMilestone, setActiveMilestone] = useState<MilestoneInfo | null>(null);
  const shownMilestonesRef = useRef<Set<string>>(new Set());

  const mounted = useMounted();
  const { toast } = useToast();

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth() + 1;

  const historyCompletions = useMemo(
    () => (allCompletions.length > 0 ? allCompletions : completions),
    [allCompletions, completions],
  );

  useEffect(() => {
    if (!mobileMenuHabitId) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuHabitId(null);
    };
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-habit-mobile-menu]')) {
        setMobileMenuHabitId(null);
      }
    };
    document.addEventListener('keydown', handleEsc);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [mobileMenuHabitId]);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  useEffect(() => {
    loadCompletions(year, month);
    loadMonthlyGoal(year, month);
  }, [year, month, loadCompletions, loadMonthlyGoal]);

  const startStr = useMemo(
    () => toDateString(startOfMonth(currentMonth)),
    [currentMonth],
  );
  const endStr = useMemo(
    () => toDateString(endOfMonth(currentMonth)),
    [currentMonth],
  );

  const allDays = useMemo(() => {
    return eachDayOfInterval({
      start: startOfMonth(currentMonth),
      end: endOfMonth(currentMonth),
    });
  }, [currentMonth]);

  const endOfToday = useMemo(() => {
    const d = new Date();
    d.setHours(23, 59, 59, 999);
    return d;
  }, []);

  const startOfToday = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const dayStats = useMemo(() => {
    return allDays.map((day) => {
      const dateStr = toDateString(day);
      const done = habits.filter((h) =>
        isHabitCompletedOnDate(completions, h.id, dateStr),
      ).length;
      const total = habits.length;
      return {
        day: day.getDate(),
        dateStr,
        pct: calculateDailyCompletion(done, total),
        done,
        isToday: isToday(day),
        isFuture: day > endOfToday,
      };
    });
  }, [allDays, habits, completions, endOfToday]);

  const analysisData = useMemo(() => {
    const fallbackDays = allDays.length;
    return habits.map((habit) => {
      const fact = countCompletionsInRange(
        completions,
        habit.id,
        startStr,
        endStr,
      );
      const goal = monthlyGoal?.habit_targets?.[habit.id] ?? fallbackDays;
      const pct = calculateHabitProgress(fact, goal);
      return { habit, goal, fact, pct };
    });
  }, [habits, completions, startStr, endStr, monthlyGoal, allDays.length]);

  const overallPct = useMemo(() => {
    if (analysisData.length === 0) return 0;
    return calculateAverageProgress(analysisData.map((d) => d.pct));
  }, [analysisData]);

  const getHabitStreak = useCallback(
    (habitId: string) => {
      let streak = 0;
      const check = new Date();
      const todayStr = toDateString(check);
      if (!isHabitCompletedOnDate(historyCompletions, habitId, todayStr)) {
        check.setDate(check.getDate() - 1);
      }
      for (let i = 0; i < 365; i++) {
        if (isHabitCompletedOnDate(historyCompletions, habitId, toDateString(check))) {
          streak++;
          check.setDate(check.getDate() - 1);
        } else {
          break;
        }
      }
      return streak;
    },
    [historyCompletions],
  );

  const handleToggleHabit = useCallback(
    (habitId: string, dateStr: string) => {
      const todayStr = toDateString(new Date());
      const isAlreadyDone = isHabitCompletedOnDate(
        historyCompletions,
        habitId,
        dateStr,
      );

      if (!isAlreadyDone && dateStr === todayStr) {
        const currentStreak = getHabitStreak(habitId);
        const nextStreak = currentStreak + 1;
        if ([7, 30, 100].includes(nextStreak)) {
          const key = `${habitId}-${nextStreak}`;
          if (!shownMilestonesRef.current.has(key)) {
            shownMilestonesRef.current.add(key);
            const mData: MilestoneInfo =
              nextStreak === 100
                ? {
                    days: 100,
                    title: tr.milestones.streak100Title,
                    desc: tr.milestones.streak100Desc,
                    icon: '100',
                  }
                : nextStreak === 30
                  ? {
                      days: 30,
                      title: tr.milestones.streak30Title,
                      desc: tr.milestones.streak30Desc,
                      icon: '30',
                    }
                  : {
                      days: 7,
                      title: tr.milestones.streak7Title,
                      desc: tr.milestones.streak7Desc,
                      icon: '7',
                    };
            setActiveMilestone(mData);
          }
        }
      }

      toggleCompletion(habitId, dateStr);
    },
    [historyCompletions, toggleCompletion, getHabitStreak, tr],
  );

  const handleMoveHabit = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= habits.length) return;
    const newOrder = [...habits];
    const [moved] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, moved);
    reorderHabits(newOrder.map((h) => h.id));
    toast({ message: tr.toast.habitUpdated, variant: 'info' });
  };

  const handleSaveHabit = useCallback(
    (data: { name: string; icon: string; color: string; target?: number }) => {
      const { target, ...fields } = data;
      if (editingHabit) {
        updateHabit(editingHabit.id, fields);
        if (target) setHabitTarget(editingHabit.id, target);
        toast({ message: tr.toast.habitUpdated, variant: 'success' });
      } else {
        const newHabit = addHabit(fields);
        if (target) setHabitTarget(newHabit.id, target);
        toast({ message: tr.toast.habitAdded, variant: 'success' });
      }
      setEditingHabit(null);
      setShowModal(false);
    },
    [editingHabit, updateHabit, setHabitTarget, addHabit, toast, tr],
  );

  const confirmDeleteHabit = () => {
    if (!habitToDelete) return;
    const name = getHabitDisplayName(habitToDelete, language);
    deleteHabit(habitToDelete.id);
    toast({ message: `${name}: ${tr.toast.habitDeleted}`, variant: 'info' });
    setHabitToDelete(null);
  };

  const monthLabel = `${tr.months[month - 1]} ${year}`;

  if (!mounted || isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton height={240} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Skeleton height={120} />
          <Skeleton height={120} />
          <Skeleton height={120} />
        </div>
        <Skeleton height={380} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Desktop Today Hero */}
      <TodayHero onCheckHabit={handleToggleHabit} />

      {/* Desktop 3 Stat Cards */}
      <MonthStatsCards />

      {/* Phone (<768px) Default Today Screen OR Toggle Back to Today when Grid open */}
      {mobileView === 'today' ? (
        <TodayView
          habits={habits}
          completions={historyCompletions}
          todayStr={toDateString(new Date())}
          language={language}
          onToggle={handleToggleHabit}
          onSwitchToGrid={() => setMobileView('grid')}
          onAddHabit={() => {
            setEditingHabit(null);
            setShowModal(true);
          }}
          onDeleteHabit={(h) => setHabitToDelete(h)}
          tr={tr}
        />
      ) : (
        <div className="md:hidden flex items-center justify-between gap-2">
          <Segmented
            size="sm"
            value="grid"
            ariaLabel={tr.greeting.monthView}
            onChange={(val) => {
              if (val === 'today') setMobileView('today');
            }}
            options={[
              { value: 'today', label: tr.greeting.todayView },
              { value: 'grid', label: tr.greeting.monthView },
            ]}
          />
        </div>
      )}

      {/* Print Sheet Header */}
      <div className="print-show pb-3 mb-2 border-b border-[var(--line-strong)]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold font-display text-[var(--text)]">
              {tr.tracker.title} — {monthLabel}
            </h1>
            <p className="text-xs text-[var(--text-2)] mt-0.5">
              {tr.appTagline}
            </p>
          </div>
          <div className="text-right text-xs text-[var(--muted)] tabular-nums">
            {formatDotDate(new Date())}
          </div>
        </div>
      </div>

      {/* Monthly Habits Matrix & Integrated Execution Trend */}
      <div className={mobileView === 'today' ? 'hidden md:block print:block' : 'block'}>
        <HudPanel className="overflow-hidden">
          {/* Header Bar */}
          <div className="flex items-center justify-between gap-4 flex-wrap p-5 sm:p-6 border-b border-[var(--line)] bg-[var(--panel)]">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg sm:text-xl font-semibold uppercase tracking-[0.06em] text-[var(--text)]">
                {tr.tracker.habits}
              </h2>
              <Tag variant="electric">{habits.length}</Tag>
            </div>

            {/* Month Navigator */}
            <div className="no-print flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateMonth('prev')}
                className="flex min-w-[40px] min-h-[40px] items-center justify-center border border-[var(--line-strong)] bg-[var(--raised)] text-[var(--text)] hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] transition-colors cursor-pointer"
                aria-label={tr.tracker.prevMonth}
              >
                <ChevronLeft size={17} />
              </button>
              <span className="min-w-[164px] text-center font-display text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[var(--text)]">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={() => navigateMonth('next')}
                className="flex min-w-[40px] min-h-[40px] items-center justify-center border border-[var(--line-strong)] bg-[var(--raised)] text-[var(--text)] hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] transition-colors cursor-pointer"
                aria-label={tr.tracker.nextMonth}
              >
                <ChevronRight size={17} />
              </button>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setEditingHabit(null);
                setShowModal(true);
              }}
              leftIcon={<Plus size={15} strokeWidth={2.4} />}
            >
              {tr.tracker.addHabit}
            </Button>
          </div>

          {habits.length === 0 ? (
            <div className="p-8 sm:p-12">
              <EmptyState
                icon={<CheckSquare size={22} />}
                title={tr.tracker.noHabits}
                description={tr.tracker.noHabitsDesc}
                actionLabel={tr.tracker.addHabit}
                onAction={() => {
                  setEditingHabit(null);
                  setShowModal(true);
                }}
                secondaryLabel={tr.tracker.howItWorks}
                secondaryHref="/instruction"
              />
            </div>
          ) : (
            <>
              {/* Scrollable Table */}
              <div className="overflow-x-auto print-table-scroll relative">
                <table
                  className="w-full border-collapse text-left"
                  style={{ minWidth: '1120px' }}
                >
                  <thead>
                    <tr className="border-b border-[var(--line)] bg-[var(--panel)]">
                      <th
                        className="sticky left-0 z-30 px-4 py-3.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)] bg-[var(--panel)] border-r border-[var(--line)] min-w-[232px]"
                        style={{ boxShadow: '4px 0 14px var(--sticky-shadow)' }}
                      >
                        {tr.tracker.habit}
                      </th>

                      {allDays.map((day) => {
                        const dowIdx = getDayOfWeek(day);
                        const isWeekend = dowIdx >= 5;
                        const today = isToday(day);
                        return (
                          <th
                            key={toDateString(day)}
                            className={[
                              'text-center py-3 px-0.5 border-r border-[var(--line)]',
                              today
                                ? 'bg-[var(--glow-soft)]'
                                : isWeekend
                                  ? 'bg-[var(--weekend)]/[0.04]'
                                  : '',
                            ].join(' ')}
                            style={{ width: '35px', minWidth: '35px' }}
                          >
                            <div
                              className="font-display text-xs font-semibold uppercase mb-1"
                              style={{
                                color: today
                                  ? 'var(--electric-text)'
                                  : isWeekend
                                    ? 'var(--weekend)'
                                    : 'var(--muted)',
                              }}
                            >
                              {tr.tracker.weekdays[dowIdx]}
                            </div>
                            <div
                              className={[
                                'mx-auto w-[26px] h-6 flex items-center justify-center font-display text-xs font-bold tabular-nums rounded-none',
                                today
                                  ? 'bg-[var(--electric-fill)] text-[var(--on-electric)] shadow-[0_0_12px_var(--glow)]'
                                  : 'text-[var(--text)]',
                              ].join(' ')}
                            >
                              {day.getDate()}
                            </div>
                          </th>
                        );
                      })}

                      <th className="text-right py-3.5 px-4 font-display text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)] min-w-[152px]">
                        {tr.tracker.completed}
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {habits.map((habit, hIdx) => {
                      const habitStreak = getHabitStreak(habit.id);
                      const analysis = analysisData.find(
                        (a) => a.habit.id === habit.id,
                      );
                      const fact = analysis?.fact ?? 0;
                      const goal = analysis?.goal ?? allDays.length;
                      const displayName = getHabitDisplayName(habit, language);

                      return (
                        <tr
                          key={habit.id}
                          className="group border-b border-[var(--line)] hover:bg-[var(--raised)] transition-colors"
                        >
                          {/* Sticky Left Habit Column */}
                          <td
                            className="sticky left-0 z-20 px-4 py-2.5 bg-[var(--panel)] group-hover:bg-[var(--raised)] border-r border-[var(--line)] transition-colors"
                            style={{
                              boxShadow: '4px 0 14px var(--sticky-shadow)',
                            }}
                          >
                            <div className="flex items-center justify-between gap-2.5">
                              <div className="flex items-center gap-3 min-w-0">
                                <IconSquare size="sm">
                                  <HabitIcon
                                    icon={habit.icon || 'target'}
                                    size={15}
                                  />
                                </IconSquare>
                                <div className="min-w-0">
                                  <span
                                    className="block truncate text-sm font-medium text-[var(--text)]"
                                    title={displayName}
                                  >
                                    {displayName}
                                  </span>
                                  {habitStreak > 0 && (
                                    <span className="inline-flex items-center gap-1 text-xs text-[var(--text-2)] mt-0.5">
                                      <Flame
                                        size={12}
                                        className="text-[var(--electric-text)] animate-flame"
                                      />
                                      <span>
                                        {formatDays(habitStreak, language)}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Desktop hover/focus quick actions */}
                              <div className="hidden sm:flex items-center gap-0.5 opacity-75 lg:opacity-45 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleMoveHabit(hIdx, 'up')}
                                  disabled={hIdx === 0}
                                  className="p-1.5 text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--line)] disabled:opacity-25 cursor-pointer"
                                  aria-label={`${displayName}: ${tr.tracker.moveUp}`}
                                  title={tr.tracker.moveUp}
                                >
                                  <ChevronUp size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveHabit(hIdx, 'down')}
                                  disabled={hIdx === habits.length - 1}
                                  className="p-1.5 text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--line)] disabled:opacity-25 cursor-pointer"
                                  aria-label={`${displayName}: ${tr.tracker.moveDown}`}
                                  title={tr.tracker.moveDown}
                                >
                                  <ChevronDown size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingHabit(habit);
                                    setShowModal(true);
                                  }}
                                  className="p-1.5 text-[var(--text-2)] hover:text-[var(--electric-text)] hover:bg-[var(--line)] cursor-pointer"
                                  aria-label={`${displayName}: ${tr.tracker.editHabit}`}
                                  title={tr.tracker.editHabit}
                                >
                                  <Edit2 size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setHabitToDelete(habit)}
                                  className="p-1.5 text-[var(--text-2)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                                  aria-label={`${displayName}: ${tr.tracker.deleteHabit}`}
                                  title={tr.tracker.deleteHabit}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>

                              {/* Touch Actions Menu */}
                              <div className="sm:hidden relative shrink-0" data-habit-mobile-menu>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMobileMenuHabitId(
                                      mobileMenuHabitId === habit.id
                                        ? null
                                        : habit.id,
                                    )
                                  }
                                  className="inline-flex min-w-[36px] min-h-[36px] items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer"
                                  aria-label={tr.tracker.editHabit}
                                >
                                  <MoreHorizontal size={16} />
                                </button>
                                {mobileMenuHabitId === habit.id && (
                                  <div className="hud-panel absolute right-0 top-full mt-1 z-50 bg-[var(--panel)] border border-[var(--line-strong)] min-w-[152px] shadow-2xl">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleMoveHabit(hIdx, 'up');
                                        setMobileMenuHabitId(null);
                                      }}
                                      disabled={hIdx === 0}
                                      className="flex w-full min-h-[40px] items-center gap-2 px-3 py-2 text-xs text-left text-[var(--text)] hover:bg-[var(--raised)] disabled:opacity-30"
                                    >
                                      <ChevronUp size={13} /> {tr.tracker.moveUp}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleMoveHabit(hIdx, 'down');
                                        setMobileMenuHabitId(null);
                                      }}
                                      disabled={hIdx === habits.length - 1}
                                      className="flex w-full min-h-[40px] items-center gap-2 px-3 py-2 text-xs text-left text-[var(--text)] hover:bg-[var(--raised)] disabled:opacity-30"
                                    >
                                      <ChevronDown size={13} />{' '}
                                      {tr.tracker.moveDown}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingHabit(habit);
                                        setShowModal(true);
                                        setMobileMenuHabitId(null);
                                      }}
                                      className="flex w-full min-h-[40px] items-center gap-2 px-3 py-2 text-xs text-left text-[var(--electric-text)] hover:bg-[var(--raised)]"
                                    >
                                      <Edit2 size={13} /> {tr.tracker.editHabit}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setHabitToDelete(habit);
                                        setMobileMenuHabitId(null);
                                      }}
                                      className="flex w-full min-h-[40px] items-center gap-2 px-3 py-2 text-xs text-left text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                                    >
                                      <Trash2 size={13} />{' '}
                                      {tr.tracker.deleteHabit}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Checkboxes with streak connectors */}
                          {allDays.map((day, dIdx) => {
                            const dateStr = toDateString(day);
                            const checked = isHabitCompletedOnDate(
                              completions,
                              habit.id,
                              dateStr,
                            );
                            const today = isToday(day);
                            const isPast = day < startOfToday;
                            const isFuture = day > endOfToday;
                            const dowIdx = getDayOfWeek(day);
                            const isWeekend = dowIdx >= 5;

                            const prevDay = dIdx > 0 ? allDays[dIdx - 1] : null;
                            const nextDay =
                              dIdx < allDays.length - 1
                                ? allDays[dIdx + 1]
                                : null;
                            const prevDone = prevDay
                              ? isHabitCompletedOnDate(
                                  completions,
                                  habit.id,
                                  toDateString(prevDay),
                                )
                              : false;
                            const nextDone = nextDay
                              ? isHabitCompletedOnDate(
                                  completions,
                                  habit.id,
                                  toDateString(nextDay),
                                )
                              : false;

                            return (
                              <td
                                key={dateStr}
                                className={[
                                  'p-0 text-center border-r border-[var(--line)]',
                                  isWeekend && !today
                                    ? 'bg-[var(--weekend)]/[0.03]'
                                    : '',
                                ].join(' ')}
                              >
                                <HabitCell
                                  checked={checked}
                                  linkL={prevDone}
                                  linkR={nextDone}
                                  isToday={today}
                                  isPast={isPast && !checked}
                                  isFuture={isFuture}
                                  habitName={displayName}
                                  dateStr={dateStr}
                                  onToggle={() =>
                                    handleToggleHabit(habit.id, dateStr)
                                  }
                                />
                              </td>
                            );
                          })}

                          {/* Right DONE Column */}
                          <td className="px-4 py-2.5 text-right">
                            <div className="flex flex-col items-end gap-1.5">
                              <span className="font-display text-sm font-semibold tabular-nums text-[var(--text)]">
                                {fact}
                                <span className="text-xs font-normal text-[var(--muted)]">
                                  /{goal}
                                </span>
                              </span>
                              <span className="block w-[88px] h-1 bg-[var(--off)]">
                                <span
                                  className="block h-full bg-[var(--electric-fill)] transition-[width] duration-300"
                                  style={{
                                    width: `${Math.min(100, Math.round((fact / Math.max(1, goal)) * 100))}%`,
                                    boxShadow:
                                      fact > 0
                                        ? '0 0 8px var(--glow)'
                                        : 'none',
                                  }}
                                />
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>

                  {/* Summary Figure Rows */}
                  <tfoot>
                    <tr className="border-t border-[var(--line)] bg-[var(--raised)]">
                      <td
                        className="sticky left-0 z-20 px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--electric-text)] bg-[var(--raised)] border-r border-[var(--line)]"
                        style={{ boxShadow: '4px 0 14px var(--sticky-shadow)' }}
                      >
                        {tr.tracker.progressPct}
                      </td>
                      {dayStats.map((stat) => (
                        <td
                          key={`pct-${stat.dateStr}`}
                          className={`text-center font-display text-xs font-semibold tabular-nums border-r border-[var(--line)] py-2.5 ${
                            stat.isToday ? 'bg-[var(--glow-soft)]' : ''
                          }`}
                          style={{
                            color: stat.isFuture
                              ? 'var(--muted)'
                              : stat.pct > 0
                                ? 'var(--text)'
                                : 'var(--muted)',
                          }}
                        >
                          {stat.isFuture ? '—' : `${stat.pct}%`}
                        </td>
                      ))}
                      <td className="text-right px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.08em] tabular-nums text-[var(--electric-text)]">
                        {overallPct.toFixed(0)}% {tr.tracker.monthShort}
                      </td>
                    </tr>

                    <tr className="border-t border-[var(--line)] bg-[var(--raised)]">
                      <td
                        className="sticky left-0 z-20 px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--electric-text)] bg-[var(--raised)] border-r border-[var(--line)]"
                        style={{ boxShadow: '4px 0 14px var(--sticky-shadow)' }}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Check size={14} strokeWidth={2.8} />
                          <span>{tr.tracker.completed}</span>
                        </span>
                      </td>
                      {dayStats.map((stat) => (
                        <td
                          key={`done-${stat.dateStr}`}
                          className={`text-center font-display text-xs font-semibold tabular-nums border-r border-[var(--line)] py-2.5 ${
                            stat.isToday ? 'bg-[var(--glow-soft)]' : ''
                          }`}
                          style={{
                            color: stat.isFuture
                              ? 'var(--muted)'
                              : stat.done > 0
                                ? 'var(--electric-text)'
                                : 'var(--muted)',
                          }}
                        >
                          {stat.isFuture ? '—' : stat.done}
                        </td>
                      ))}
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Execution Trend integrated inside same Habits card */}
              <ExecutionTrendPanel
                habits={habits}
                allCompletions={allCompletions}
                currentMonth={currentMonth}
                dayStats={dayStats}
                overallPct={overallPct}
                onSelectMonth={setCurrentMonth}
                tr={tr}
              />
            </>
          )}
        </HudPanel>
      </div>

      {/* Add / Edit Habit Modal */}
      <AddHabitModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingHabit(null);
        }}
        onSave={handleSaveHabit}
        onDelete={(h) => setHabitToDelete(h)}
        editHabit={editingHabit}
        existingHabits={habits}
      />

      {/* Sharp Delete Habit Confirmation Modal */}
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

      {/* Streak Milestone Modal */}
      <MilestoneCelebrationModal
        milestone={activeMilestone}
        onClose={() => setActiveMilestone(null)}
      />
    </div>
  );
}
