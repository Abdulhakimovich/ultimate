'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Flame, Info, Sparkles, Check } from 'lucide-react';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { useProfileStore } from '@/store/profileStore';
import { t } from '@/lib/i18n';
import { toDateString } from '@/lib/utils/dates';
import { isHabitCompletedOnDate } from '@/lib/utils/calculations';
import { getHabitDisplayName } from '@/lib/utils/habitDisplay';
import { formatDays } from '@/lib/utils/plural';
import { triggerFeedback } from '@/lib/feedback';
import HudPanel from '@/components/ui/HudPanel';
import Ring from '@/components/ui/Ring';
import Tag from '@/components/ui/Tag';
import IconSquare from '@/components/ui/IconSquare';
import SegmentedBar from '@/components/ui/SegmentedBar';
import HabitIcon from '@/components/ui/HabitIcon';

interface TodayHeroProps {
  onCheckHabit?: (habitId: string, dateStr: string) => void;
}

/**
 * Desktop chamfered motivation hero: greeting (first name), Atomic Habits nudge,
 * 200px segmented progress ring with hot-core tip, 60px streak counter + tier + segmented bar,
 * UP NEXT interactive chips, and 600ms electric-arc flash on all-done.
 */
export default function TodayHero({ onCheckHabit }: TodayHeroProps) {
  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const allCompletions = useHabitsStore((s) => s.allCompletions);
  const toggleCompletion = useHabitsStore((s) => s.toggleCompletion);
  const language = useLanguageStore((s) => s.language);
  const profile = useProfileStore((s) => s.profile);
  const tr = t(language);

  const historyCompletions = useMemo(
    () => (allCompletions.length > 0 ? allCompletions : completions),
    [allCompletions, completions],
  );

  const [quoteIdx, setQuoteIdx] = useState(0);
  const [arcFlashKey, setArcFlashKey] = useState(0);
  const [showArcFlash, setShowArcFlash] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % tr.tracker.inspirational.length);
    }, 12000);
    return () => clearInterval(timer);
  }, [tr.tracker.inspirational.length]);

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toDateString(today), [today]);

  const yesterdayStr = useMemo(() => {
    const y = new Date();
    y.setDate(y.getDate() - 1);
    return toDateString(y);
  }, []);

  const totalHabits = habits.length;

  const remainingToday = useMemo(() => {
    return habits.filter((h) => !isHabitCompletedOnDate(historyCompletions, h.id, todayStr));
  }, [habits, historyCompletions, todayStr]);

  const doneToday = totalHabits - remainingToday.length;
  const isAllDone = totalHabits > 0 && remainingToday.length === 0;
  const todayPct = totalHabits > 0 ? Math.round((doneToday / totalHabits) * 100) : 0;

  const missedYesterday = useMemo(() => {
    if (totalHabits === 0) return false;
    const completedYesterday = habits.filter((h) =>
      isHabitCompletedOnDate(historyCompletions, h.id, yesterdayStr),
    );
    return completedYesterday.length < totalHabits;
  }, [habits, historyCompletions, yesterdayStr, totalHabits]);

  const calculateStreak = useCallback(
    (habitId: string) => {
      let streak = 0;
      const check = new Date();
      if (!isHabitCompletedOnDate(historyCompletions, habitId, todayStr)) {
        check.setDate(check.getDate() - 1);
      }
      for (let i = 0; i < 365; i++) {
        const dStr = toDateString(check);
        if (isHabitCompletedOnDate(historyCompletions, habitId, dStr)) {
          streak++;
          check.setDate(check.getDate() - 1);
        } else {
          break;
        }
      }
      return streak;
    },
    [historyCompletions, todayStr],
  );

  const heroStreak = useMemo(() => {
    if (totalHabits === 0) return 0;
    return Math.max(0, ...habits.map((h) => calculateStreak(h.id)));
  }, [habits, totalHabits, calculateStreak]);

  const milestone = useMemo(() => {
    if (heroStreak < 7) {
      return {
        tier: tr.tracker.pathStarter,
        target: 7,
        daysTo: Math.max(0, 7 - heroStreak),
        filledSegments: heroStreak,
      };
    }
    if (heroStreak < 30) {
      return {
        tier: tr.tracker.habitStreaker,
        target: 30,
        daysTo: Math.max(0, 30 - heroStreak),
        filledSegments: Math.max(1, Math.round(((heroStreak - 7) / 23) * 7)),
      };
    }
    if (heroStreak < 100) {
      return {
        tier: tr.tracker.consistencyMaster,
        target: 100,
        daysTo: Math.max(0, 100 - heroStreak),
        filledSegments: Math.max(1, Math.round(((heroStreak - 30) / 70) * 7)),
      };
    }
    return {
      tier: tr.tracker.legendaryDiscipline,
      target: 365,
      daysTo: Math.max(0, 365 - heroStreak),
      filledSegments: 7,
    };
  }, [heroStreak, tr]);

  const greetingText = useMemo(() => {
    const hour = today.getHours();
    let g = tr.greeting.morning;
    if (hour >= 12 && hour < 18) {
      g = tr.greeting.afternoon;
    } else if (hour >= 18 || hour < 5) {
      g = tr.greeting.evening;
    }
    const fullName = profile?.display_name?.trim() || '';
    const firstName = fullName ? fullName.split(/\s+/)[0] : '';
    return firstName ? `${g}, ${firstName}.` : `${g}.`;
  }, [today, tr, profile?.display_name]);

  const dateHeader = useMemo(() => {
    const locale = language === 'ru' ? 'ru-RU' : language === 'uz' ? 'uz-UZ' : 'en-US';
    const dayName = today.toLocaleDateString(locale, { weekday: 'long' }).toUpperCase();
    const dayNum = today.getDate();
    const monthName = today
      .toLocaleDateString(locale, { month: 'short' })
      .replace('.', '')
      .toUpperCase();
    const yearNum = today.getFullYear();
    return `${dayName} · ${dayNum} ${monthName} ${yearNum}`;
  }, [today, language]);

  const handleQuickCheck = (habitId: string) => {
    if (remainingToday.length === 1) {
      triggerFeedback('celebrate');
      setArcFlashKey((k) => k + 1);
      setShowArcFlash(true);
      setTimeout(() => {
        setShowArcFlash(false);
      }, 650);
    } else {
      triggerFeedback('check');
    }

    if (onCheckHabit) {
      onCheckHabit(habitId, todayStr);
    } else {
      toggleCompletion(habitId, todayStr);
    }
  };

  if (totalHabits === 0) return null;

  return (
    <section className="hidden md:block" aria-label={tr.greeting.todayView}>
      <HudPanel
        chamfer="hero"
        glow
        innerClassName="relative overflow-hidden"
        style={{
          background: undefined,
        }}
      >
        {/* Top subtle radial highlight inside panel */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(640px 260px at 14% 0%, var(--glow-soft), transparent 72%)',
          }}
        />

        {/* 600ms Electric Arc Flash on finishing last habit of the day */}
        {showArcFlash && (
          <svg
            key={arcFlashKey}
            aria-hidden="true"
            viewBox="0 0 1000 320"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          >
            <polyline
              points="0,42 180,42 230,18 390,18 440,56 610,56 670,12 850,12 910,36 1000,36"
              fill="none"
              stroke="var(--core)"
              strokeWidth="2.5"
              className="animate-arc-flash"
              style={{ filter: 'drop-shadow(0 0 12px var(--electric))' }}
            />
          </svg>
        )}

        {/* Main 3-Column Hero Content */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,300px)] items-center gap-8 px-8 lg:px-10 py-8 lg:py-9">
          {/* Left: Date line, First-Name Greeting, Quote & Atomic Habits strip */}
          <div className="min-w-0 space-y-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-3 font-display text-xs font-semibold tracking-[0.16em] text-[var(--electric-text)]">
                <span
                  aria-hidden="true"
                  className="inline-block w-[22px] h-[2px] bg-[var(--electric-fill)]"
                  style={{ boxShadow: '0 0 10px var(--glow)' }}
                />
                <span>{dateHeader}</span>
              </div>

              <h1 className="font-display text-3xl lg:text-[38px] font-semibold tracking-[-0.025em] leading-[1.1] text-[var(--text)]">
                {greetingText}
              </h1>

              <p className="text-sm text-[var(--text-2)] leading-relaxed max-w-xl">
                {tr.tracker.inspirational[quoteIdx % tr.tracker.inspirational.length]}
              </p>
            </div>

            {/* Electric-blue nudge strip ("Never miss twice" only when yesterday missed and today open) */}
            <div className="inline-flex max-w-xl items-center gap-3 border border-[var(--line-strong)] bg-[var(--glow-soft)] px-4 py-2.5 text-sm">
              {isAllDone ? (
                <>
                  <Sparkles size={17} className="shrink-0 text-[var(--electric-text)]" />
                  <span className="text-[var(--text-2)]">
                    {tr.tracker.perfectDayBanner}{' '}
                    <strong className="font-semibold text-[var(--text)]">
                      {tr.tracker.perfectDayBold}
                    </strong>
                  </span>
                </>
              ) : missedYesterday ? (
                <>
                  <Info size={17} className="shrink-0 text-[var(--electric-text)]" />
                  <span className="text-[var(--text-2)]">
                    {tr.tracker.neverMissTwice}{' '}
                    <strong className="font-semibold text-[var(--text)]">
                      {tr.tracker.neverMissTwiceBold}
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <Info size={17} className="shrink-0 text-[var(--electric-text)]" />
                  <span className="text-[var(--text-2)]">
                    {tr.greeting.encouragement}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Center: 200px Segmented Electric Ring */}
          <div className="flex items-center justify-center">
            <Ring
              percentage={todayPct}
              size={200}
              strokeWidth={14}
              orbital
              label={tr.tracker.doneTodayLabel}
              centerNode={
                <>
                  {doneToday}
                  <span className="text-2xl font-normal text-[var(--muted)]">
                    /{totalHabits}
                  </span>
                </>
              }
            />
          </div>

          {/* Right: 60px Streak Figure, Milestone Tag & Skewed Segments */}
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <IconSquare size="xl">
                <Flame size={24} className="animate-flame" />
              </IconSquare>

              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-[54px] lg:text-[60px] font-bold tabular-nums leading-none text-[var(--text)]">
                  {heroStreak}
                </span>
                <span className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-2)]">
                  {tr.tracker.dayStreakLabel}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Tag variant="electric">{milestone.tier}</Tag>
                <span className="text-xs text-[var(--text-2)]">
                  {milestone.daysTo > 0
                    ? `${formatDays(milestone.daysTo, language)} ${tr.tracker.daysToMilestone} ${milestone.target}`
                    : tr.tracker.milestoneReached}
                </span>
              </div>

              <SegmentedBar
                filled={milestone.filledSegments}
                segments={7}
                ariaLabel={`${milestone.tier}: ${milestone.filledSegments}/7`}
              />
            </div>
          </div>
        </div>

        {/* Bottom Interactive UP NEXT Row */}
        <div className="relative z-10 flex items-center gap-4 flex-wrap border-t border-[var(--line)] bg-[var(--raised)] px-8 lg:px-10 py-4">
          <span className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)] shrink-0">
            {isAllDone
              ? tr.tracker.allHabitsDone
              : `${tr.tracker.upNext} · ${remainingToday.length} ${tr.tracker.left}`}
          </span>

          <div className="flex items-center gap-2.5 flex-wrap flex-1">
            {remainingToday.slice(0, 6).map((h) => {
              const displayName = getHabitDisplayName(h, language);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleQuickCheck(h.id)}
                  aria-label={`${tr.tracker.checkHabit}: ${displayName}`}
                  className="group inline-flex min-h-[42px] items-center gap-2.5 border border-[var(--line-strong)] bg-[var(--panel)] px-3.5 py-2 hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] transition-all cursor-pointer"
                >
                  <span className="text-[var(--electric-text)] flex items-center shrink-0">
                    <HabitIcon icon={h.icon} size={15} />
                  </span>
                  <span
                    className="text-xs sm:text-sm font-medium text-[var(--text)] truncate max-w-[160px]"
                    title={displayName}
                  >
                    {displayName}
                  </span>
                  <span className="w-4 h-4 border border-[var(--line-strong)] group-hover:border-[var(--electric)] group-hover:bg-[var(--electric-fill)] flex items-center justify-center transition-colors">
                    <Check
                      size={11}
                      className="opacity-0 group-hover:opacity-100 text-[var(--on-electric)] transition-opacity"
                    />
                  </span>
                </button>
              );
            })}

            {remainingToday.length > 6 && (
              <Tag variant="muted" className="tabular-nums">
                +{remainingToday.length - 6}
              </Tag>
            )}

            {isAllDone && (
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--electric-text)]">
                <Sparkles size={15} />
                <span>{tr.tracker.allDoneToday}</span>
              </div>
            )}
          </div>
        </div>
      </HudPanel>
    </section>
  );
}
