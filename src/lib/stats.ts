import type { Habit, HabitCompletion } from './types';
import { toDateString } from './utils/dates';

/** Parse YYYY-MM-DD in local time without UTC shift. */
export function parseLocalYmd(ymd: string): Date | null {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

/** Inclusive day count between two local calendar dates (0 if end < start). */
export function diffDaysInclusive(start: Date, end: Date): number {
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  if (e < s) return 0;
  return Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
}

/** Determine earliest tracked date across active completions and habit creation dates. */
export function getTrackingStartDate(
  activeHistory: HabitCompletion[],
  habits: Habit[],
  todayStart: Date,
): Date {
  const todayStr = toDateString(todayStart);
  const candidates: string[] = [];
  for (const c of activeHistory) {
    if (c.completed_date) candidates.push(c.completed_date);
  }
  for (const h of habits) {
    if (h.created_at) {
      const created = new Date(h.created_at);
      if (!Number.isNaN(created.getTime())) {
        const createdStr = toDateString(created);
        candidates.push(createdStr <= todayStr ? createdStr : todayStr);
      }
    }
  }
  candidates.sort();
  if (candidates.length === 0) return todayStart;
  const parsed = parseLocalYmd(candidates[0]);
  return parsed && parsed <= todayStart ? parsed : todayStart;
}

export interface HabitStats {
  activeHabits: number;
  totalCompletions: number;
  currentStreak: number;
  bestStreak: number;
  completionRate: number;
}

/**
 * Pure streak calculation:
 * - A day counts if at least one habit was completed on that day.
 * - Current streak ends today (or yesterday if today has no check yet).
 * - Best streak is the longest consecutive run of days across all completions.
 */
export function computeStreaks(completions: HabitCompletion[]): { currentStreak: number; bestStreak: number } {
  if (completions.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const completedDays = new Set<string>();
  for (const c of completions) {
    completedDays.add(c.completed_date);
  }

  const today = new Date();
  const todayStr = toDateString(today);

  // Check current streak
  let currentStreak = 0;
  const checkDate = new Date(today);
  const doneToday = completedDays.has(todayStr);
  if (!doneToday) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Count backwards day by day
  while (true) {
    const dStr = toDateString(checkDate);
    if (completedDays.has(dStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  // Calculate best streak: sort unique dates ascending and find longest consecutive run
  const sortedDates = Array.from(completedDays).sort();
  let bestStreak = 0;
  let run = 0;
  let prevDate: Date | null = null;

  for (const dateStr of sortedDates) {
    const parts = dateStr.split('-').map(Number);
    const currD = new Date(parts[0], parts[1] - 1, parts[2]);

    if (!prevDate) {
      run = 1;
    } else {
      const diffMs = currD.getTime() - prevDate.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        run++;
      } else if (diffDays > 1) {
        run = 1;
      }
    }
    if (run > bestStreak) {
      bestStreak = run;
    }
    prevDate = currD;
  }

  return {
    currentStreak,
    bestStreak: Math.max(currentStreak, bestStreak),
  };
}

/**
 * This month's completion rate across active habits, over the days elapsed so
 * far (the same rule as the Analytics page):
 * completions / (habitCount * today's day of month) * 100
 */
export function computeThisMonthRate(completions: HabitCompletion[], activeHabits: Habit[]): number {
  if (activeHabits.length === 0) return 0;
  const activeIds = new Set(activeHabits.map((h) => h.id));
  const today = toDateString(new Date());
  const monthPrefix = today.slice(0, 7);
  const elapsedDays = Number(today.slice(8, 10));

  const done = completions.filter(
    (c) =>
      activeIds.has(c.habit_id) &&
      c.completed_date.startsWith(monthPrefix) &&
      c.completed_date <= today,
  ).length;

  return Math.min(100, Math.round((done / (activeHabits.length * elapsedDays)) * 100));
}
