'use client';

import { useMemo } from 'react';
import { Check, Flame, Info, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { Habit, HabitCompletion } from '@/lib/types';
import { isHabitCompletedOnDate } from '@/lib/utils/calculations';
import { toDateString } from '@/lib/utils/dates';
import { getHabitDisplayName } from '@/lib/utils/habitDisplay';
import { formatDays, streakLabel } from '@/lib/utils/plural';
import { formatEyebrowDate } from '@/lib/utils/dateLabels';
import { triggerFeedback } from '@/lib/feedback';
import { t, type Language } from '@/lib/i18n';
import { useProfileStore } from '@/store/profileStore';
import HudPanel from '@/components/ui/HudPanel';
import Ring from '@/components/ui/Ring';
import IconSquare from '@/components/ui/IconSquare';
import SegmentedBar from '@/components/ui/SegmentedBar';
import Segmented from '@/components/ui/Segmented';
import Button from '@/components/ui/Button';
import HabitIcon from '@/components/ui/HabitIcon';
import EmptyState from '@/components/ui/EmptyState';

interface TodayViewProps {
  habits: Habit[];
  completions: HabitCompletion[];
  todayStr: string;
  language: Language;
  onToggle: (habitId: string, dateStr: string) => void;
  onSwitchToGrid: () => void;
  onAddHabit: () => void;
  onDeleteHabit?: (habit: Habit) => void;
  tr: ReturnType<typeof t>;
}

/**
 * Default phone (<768px) Today screen matching the electric-blue prototype:
 * greeting header, 132px segmented Ring + Streak Stack, Atomic Habits nudge,
 * 56px habit rows with 7-day electric dot strip and 44px check buttons, and mode toggle.
 */
export default function TodayView({
  habits,
  completions,
  todayStr,
  language,
  onToggle,
  onSwitchToGrid,
  onAddHabit,
  onDeleteHabit,
  tr,
}: TodayViewProps) {
  const profile = useProfileStore((s) => s.profile);

  const today = useMemo(() => new Date(), []);

  const yesterdayStr = useMemo(() => {
    const y = new Date();
    y.setDate(y.getDate() - 1);
    return toDateString(y);
  }, []);

  const last7Days = useMemo(() => {
    const days: { dateStr: string; label: string; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayIdx = (d.getDay() + 6) % 7;
      days.push({
        dateStr: toDateString(d),
        label: tr.tracker.weekdays[dayIdx] || '',
        isToday: i === 0,
      });
    }
    return days;
  }, [tr]);

  const totalCount = habits.length;
  const completedTodayCount = habits.filter((h) =>
    isHabitCompletedOnDate(completions, h.id, todayStr),
  ).length;
  const pct = totalCount > 0 ? Math.round((completedTodayCount / totalCount) * 100) : 0;
  const remaining = habits.filter(
    (h) => !isHabitCompletedOnDate(completions, h.id, todayStr),
  );
  const doneHabits = habits.filter((h) =>
    isHabitCompletedOnDate(completions, h.id, todayStr),
  );
  const orderedHabits = [...remaining, ...doneHabits];

  // A habit created today cannot have been missed yesterday
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const missedYesterday = habits.some(
    (h) =>
      new Date(h.created_at) < startOfToday &&
      !isHabitCompletedOnDate(completions, h.id, yesterdayStr),
  );

  const heroStreak = useMemo(() => {
    if (totalCount === 0) return 0;
    let best = 0;
    for (const h of habits) {
      let streak = 0;
      const check = new Date();
      if (!isHabitCompletedOnDate(completions, h.id, todayStr)) {
        check.setDate(check.getDate() - 1);
      }
      for (let i = 0; i < 365; i++) {
        if (isHabitCompletedOnDate(completions, h.id, toDateString(check))) {
          streak++;
          check.setDate(check.getDate() - 1);
        } else {
          break;
        }
      }
      best = Math.max(best, streak);
    }
    return best;
  }, [habits, totalCount, completions, todayStr]);

  const streakTarget = heroStreak < 7 ? 7 : heroStreak < 30 ? 30 : 100;
  const daysToTarget = Math.max(0, streakTarget - heroStreak);
  const filledBars =
    streakTarget === 7
      ? Math.min(7, heroStreak)
      : Math.max(1, Math.min(7, Math.round((heroStreak / streakTarget) * 7)));

  const greetingText = useMemo(() => {
    const hour = today.getHours();
    let g = tr.greeting.morning;
    if (hour >= 12 && hour < 18) g = tr.greeting.afternoon;
    else if (hour >= 18 || hour < 5) g = tr.greeting.evening;

    const fullName = profile?.display_name?.trim() || '';
    const firstName = fullName ? fullName.split(/\s+/)[0] : '';
    return firstName ? `${g}, ${firstName}.` : `${g}.`;
  }, [today, tr, profile?.display_name]);

  const shortDate = useMemo(() => formatEyebrowDate(today, language, true), [today, language]);

  const handleToggle = (habitId: string) => {
    const isDone = isHabitCompletedOnDate(completions, habitId, todayStr);
    if (!isDone && remaining.length === 1) {
      triggerFeedback('celebrate');
    } else {
      triggerFeedback(!isDone ? 'check' : 'uncheck');
    }
    onToggle(habitId, todayStr);
  };

  return (
    <div className="space-y-4 md:hidden">
      {/* Greeting + Date Eyebrow */}
      <div className="space-y-2">
        <div className="flex items-center gap-2.5 font-display text-xs font-semibold tracking-[0.16em] text-[var(--electric-text)]">
          <span
            aria-hidden="true"
            className="inline-block w-[22px] h-[2px] bg-[var(--electric-fill)]"
            style={{ boxShadow: '0 0 10px var(--glow)' }}
          />
          <span>{shortDate}</span>
        </div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.02em] leading-[1.12] text-[var(--text)]">
          {greetingText}
        </h1>
      </div>

      {/* Mode Switch + Add Habit CTA */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Segmented
          size="sm"
          value="today"
          ariaLabel={tr.greeting.todayView}
          onChange={(val) => {
            if (val === 'grid') onSwitchToGrid();
          }}
          options={[
            { value: 'today', label: tr.greeting.todayView },
            { value: 'grid', label: tr.greeting.monthView },
          ]}
        />

        <Button
          variant="primary"
          size="sm"
          onClick={onAddHabit}
          leftIcon={<Plus size={15} />}
        >
          {tr.tracker.addHabit}
        </Button>
      </div>

      {totalCount === 0 ? (
        <EmptyState
          title={tr.tracker.noHabits}
          description={tr.tracker.noHabitsDesc}
          actionLabel={tr.tracker.addHabit}
          onAction={onAddHabit}
          secondaryLabel={tr.tracker.howItWorks}
          secondaryHref="/instruction"
        />
      ) : (
        <>
          {/* Compact Chamfered Ring + Streak Card */}
          <HudPanel chamfer="md" glow innerClassName="p-5 flex items-center gap-5">
            <Ring
              percentage={pct}
              size={132}
              strokeWidth={11}
              label={tr.greeting.todayView.toUpperCase()}
              centerNode={
                <>
                  {completedTodayCount}
                  <span className="text-lg font-normal text-[var(--muted)]">
                    /{totalCount}
                  </span>
                </>
              }
            />

            <div className="flex-1 min-w-0 space-y-3">
              <div className="flex items-center gap-3">
                <IconSquare size="lg">
                  <Flame size={20} className="animate-flame" />
                </IconSquare>
                <div className="min-w-0">
                  <div className="font-display text-3xl font-bold tabular-nums leading-none text-[var(--text)]">
                    {heroStreak}
                  </div>
                  <div className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-2)] mt-1">
                    {streakLabel(heroStreak, language, tr.tracker.dayStreakLabel)}
                  </div>
                </div>
              </div>

              <SegmentedBar filled={filledBars} segments={7} size="sm" />

              <p className="text-xs text-[var(--text-2)] leading-snug">
                {daysToTarget > 0
                  ? tr.tracker.daysToMilestone
                      .replace('{left}', formatDays(daysToTarget, language))
                      .replace('{target}', String(streakTarget))
                  : tr.tracker.milestoneReached}
              </p>
            </div>
          </HudPanel>

          {/* Never miss twice (only when yesterday missed & today open) / All done nudge */}
          <div className="flex items-center gap-3 border border-[var(--line-strong)] bg-[var(--glow-soft)] px-3.5 py-2.5 text-xs">
            {remaining.length === 0 ? (
              <>
                <Sparkles size={16} className="shrink-0 text-[var(--electric-text)]" />
                <span className="text-[var(--text-2)]">
                  {tr.tracker.perfectDayBanner}{' '}
                  <strong className="font-semibold text-[var(--text)]">
                    {tr.tracker.perfectDayBold}
                  </strong>
                </span>
              </>
            ) : missedYesterday ? (
              <>
                <Info size={16} className="shrink-0 text-[var(--electric-text)]" />
                <span className="text-[var(--text-2)]">
                  {tr.tracker.neverMissTwice}{' '}
                  <strong className="font-semibold text-[var(--text)]">
                    {tr.tracker.neverMissTwiceBold}
                  </strong>
                </span>
              </>
            ) : (
              <>
                <Info size={16} className="shrink-0 text-[var(--electric-text)]" />
                <span className="text-[var(--text-2)]">
                  {tr.greeting.encouragement}
                </span>
              </>
            )}
          </div>

          {/* UP NEXT / Habit List Rows */}
          <section className="space-y-2.5" aria-label={tr.tracker.habits}>
            <div className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
              {remaining.length > 0
                ? `${tr.tracker.upNext} · ${remaining.length} ${tr.tracker.left}`
                : tr.tracker.allHabitsDone}
            </div>

            <div className="space-y-2">
              {orderedHabits.map((habit) => {
                const isDoneToday = isHabitCompletedOnDate(
                  completions,
                  habit.id,
                  todayStr,
                );
                const displayName = getHabitDisplayName(habit, language);

                return (
                  <div
                    key={habit.id}
                    className="flex items-center justify-between gap-3 min-h-[60px] border border-[var(--line)] bg-[var(--panel)] px-3 py-2.5"
                  >
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <IconSquare size="sm">
                          <HabitIcon icon={habit.icon} size={15} />
                        </IconSquare>
                        <span
                          className="truncate text-sm font-medium text-[var(--text)]"
                          title={displayName}
                        >
                          {displayName}
                        </span>
                      </div>

                      {/* 7-day unified electric-blue strip */}
                      <div className="flex items-center gap-1.5">
                        {last7Days.map((day) => {
                          const done = isHabitCompletedOnDate(
                            completions,
                            habit.id,
                            day.dateStr,
                          );
                          return (
                            <div
                              key={day.dateStr}
                              className="flex flex-col items-center gap-0.5"
                              title={`${day.dateStr}`}
                            >
                              <span
                                className="flex w-4 h-4 items-center justify-center rounded-none"
                                style={{
                                  background: done ? 'var(--electric-fill)' : 'var(--off)',
                                  border: day.isToday
                                    ? '1.5px solid var(--electric-text)'
                                    : done
                                      ? '0'
                                      : '1px solid var(--line)',
                                }}
                              >
                                {done && <Check size={10} strokeWidth={3} className="text-[var(--on-electric)]" />}
                              </span>
                              <span className="text-xs leading-none text-[var(--muted)]">
                                {day.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional Delete + 44px touch check button */}
                    <div className="flex items-center gap-1 shrink-0">
                      {onDeleteHabit && (
                        <button
                          type="button"
                          onClick={() => onDeleteHabit(habit)}
                          aria-label={`${displayName}: ${tr.tracker.deleteHabit}`}
                          title={tr.tracker.deleteHabit}
                          className="flex w-10 h-10 min-w-[40px] min-h-[40px] items-center justify-center text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}

                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDoneToday}
                        aria-label={`${displayName}: ${isDoneToday ? tr.tracker.cellDone : tr.tracker.checkHabit}`}
                        onClick={() => handleToggle(habit.id)}
                        className="flex w-11 h-11 min-w-[44px] min-h-[44px] shrink-0 items-center justify-center cursor-pointer active:scale-90 transition-transform"
                      >
                        <span
                          className="flex w-[26px] h-[26px] items-center justify-center rounded-none transition-all"
                          style={{
                            background: isDoneToday ? 'var(--electric-fill)' : 'var(--off)',
                            border: isDoneToday
                              ? '0'
                              : '1.5px solid var(--line-strong)',
                            boxShadow: isDoneToday ? '0 0 12px var(--glow)' : 'none',
                          }}
                        >
                          {isDoneToday && (
                            <Check size={16} strokeWidth={3} className="text-[var(--on-electric)]" />
                          )}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
