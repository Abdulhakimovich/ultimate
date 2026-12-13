import { create } from 'zustand';
import type { Habit, HabitCompletion, MonthlyGoal } from '@/lib/types';
import * as dataHabits from '@/lib/data/habits';
import * as dataCompletions from '@/lib/data/completions';
import * as dataGoals from '@/lib/data/goals';
import { getProfile } from '@/lib/data/profile';
import { createClient } from '@/lib/supabase/client';
import { DEFAULT_HABIT_TEMPLATES } from '@/lib/defaultHabits';
import { getLegacyDataSummary, toDeterministicUUID } from '@/lib/legacy-import';
import { useLanguageStore } from '@/store/languageStore';
import { useToastStore } from '@/stores/toastStore';
import { DATA_ERRORS, errorText } from '@/lib/errors';
import { enqueue } from '@/lib/writeQueue';

const DEFAULTS_SEEDED_PREFIX = 'ult_defaults_seeded:';
let loadHabitsInFlight: Promise<void> | null = null;

// Only the newest request may write to the store (quick month switching).
let completionsRequest = 0;
let goalRequest = 0;

interface CompletionWrite {
  habitId: string;
  dateStr: string;
  /** What the screen shows */
  row: HabitCompletion | null;
  /** What the server last accepted */
  confirmed: HabitCompletion | null;
  pending: number;
  /** When this day last changed, to judge whether a fetch can have seen it */
  stamp: number;
}

const completionWrites = new Map<string, CompletionWrite>();
let writeStamp = 0;
const goalWrites = new Map<string, { pending: number; confirmed: MonthlyGoal | null }>();

/** Puts one day of one habit into the wanted state, leaving all other rows alone. */
function withCompletion(
  list: HabitCompletion[],
  habitId: string,
  dateStr: string,
  row: HabitCompletion | null
): HabitCompletion[] {
  const rest = list.filter((c) => !(c.habit_id === habitId && c.completed_date === dateStr));
  return row ? [...rest, row] : rest;
}

function monthPrefix(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

async function seedDefaultHabitsIfEligible(): Promise<Habit[]> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const localKey = `${DEFAULTS_SEEDED_PREFIX}${user.id}`;
    if (typeof window !== 'undefined') {
      try {
        if (localStorage.getItem(localKey) === '1') return [];
      } catch {}
    }

    if (user.user_metadata?.default_habits_seeded === true) {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(localKey, '1');
        } catch {}
      }
      return [];
    }

    // Never re-seed if user already created or archived habits previously
    const allExisting = await dataHabits.getAllHabits();
    if (allExisting.length > 0) {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(localKey, '1');
        } catch {}
      }
      supabase.auth.updateUser({ data: { default_habits_seeded: true } }).catch(() => {});
      return [];
    }

    // Do not pre-seed if user has un-imported legacy localStorage data waiting for prompt
    if (typeof window !== 'undefined' && getLegacyDataSummary().hasData) {
      const profile = await getProfile();
      if (profile && !profile.local_import_done_at) {
        return [];
      }
    }

    const lang = useLanguageStore.getState().language;
    const nowIso = new Date().toISOString();
    const starterHabits: Habit[] = await Promise.all(
      DEFAULT_HABIT_TEMPLATES.map(async (tpl, idx) => ({
        id: await toDeterministicUUID(user.id, tpl.key),
        user_id: user.id,
        name: tpl.names[lang] || tpl.names.en,
        icon: tpl.icon,
        color: tpl.color,
        created_at: nowIso,
        archived: false,
        sort_order: idx,
      }))
    );

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(localKey, '1');
      } catch {}
    }

    try {
      await dataHabits.createHabitsBatch(starterHabits);
    } catch (insertErr) {
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem(localKey);
        } catch {}
      }
      throw insertErr;
    }

    supabase.auth.updateUser({ data: { default_habits_seeded: true } }).catch(() => {});
    return await dataHabits.getHabits();
  } catch (err) {
    console.warn('Could not seed default habits:', err);
    return [];
  }
}

function handleError(error: unknown, kind: keyof typeof DATA_ERRORS) {
  console.error(error);
  const message = errorText(error);
  useToastStore.getState().addToast({
    message: DATA_ERRORS[kind][useLanguageStore.getState().language],
    variant: 'error',
  });
  const isAuthError =
    message.includes('JWT') ||
    message.includes('expired') ||
    message.includes('Unauthorized') ||
    message.includes('session');
  if (isAuthError && typeof window !== 'undefined') {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = '/login';
  }
}

interface HabitsState {
  habits: Habit[];
  completions: HabitCompletion[];
  allCompletions: HabitCompletion[];
  monthlyGoal: MonthlyGoal | null;
  currentMonth: Date;
  isLoading: boolean;

  // Actions
  loadHabits: () => Promise<void>;
  loadCompletions: (year: number, month: number) => Promise<void>;
  loadMonthlyGoal: (year: number, month: number) => Promise<void>;
  addHabit: (data: Omit<Habit, 'id' | 'user_id' | 'created_at' | 'archived'>) => Habit;
  updateHabit: (id: string, data: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  archiveHabit: (id: string) => void;
  reorderHabits: (orderedIds: string[]) => void;
  toggleCompletion: (habitId: string, dateStr: string) => boolean;
  setMonthlyGoalText: (text: string) => void;
  setHabitTarget: (habitId: string, target: number) => void;
  setCurrentMonth: (date: Date) => void;
  navigateMonth: (direction: 'prev' | 'next') => void;
}

export const useHabitsStore = create<HabitsState>((set, get) => ({
  habits: [],
  completions: [],
  allCompletions: [],
  monthlyGoal: null,
  currentMonth: new Date(),
  isLoading: true,

  loadHabits: async () => {
    if (loadHabitsInFlight) {
      return loadHabitsInFlight;
    }
    loadHabitsInFlight = (async () => {
      try {
        set({ isLoading: true });
        let habits = await dataHabits.getHabits();
        if (habits.length === 0) {
          const seeded = await seedDefaultHabitsIfEligible();
          if (seeded.length > 0) {
            habits = seeded;
          }
        }
        set({ habits, isLoading: false });
      } catch (err) {
        handleError(err, 'load');
        set({ isLoading: false });
      } finally {
        loadHabitsInFlight = null;
      }
    })();
    return loadHabitsInFlight;
  },

  loadCompletions: async (year: number, month: number) => {
    const request = ++completionsRequest;
    const since = writeStamp;
    try {
      let allCompletions = await dataCompletions.getAllCompletions();
      if (request !== completionsRequest) return;
      // Keep check-ins made while the fetch was on its way
      for (const w of completionWrites.values()) {
        if (w.pending > 0 || w.stamp > since) {
          allCompletions = withCompletion(allCompletions, w.habitId, w.dateStr, w.row);
        }
      }
      const prefix = monthPrefix(year, month);
      set({
        allCompletions,
        completions: allCompletions.filter((c) => c.completed_date.startsWith(prefix)),
      });
    } catch (err) {
      handleError(err, 'load');
    }
  },

  loadMonthlyGoal: async (year: number, month: number) => {
    const request = ++goalRequest;
    const current = get().monthlyGoal;
    if (current && (current.year !== year || current.month !== month)) {
      set({ monthlyGoal: null });
    }
    try {
      const goal = await dataGoals.getMonthlyGoal(year, month);
      if (request === goalRequest) set({ monthlyGoal: goal });
    } catch (err) {
      handleError(err, 'load');
    }
  },

  addHabit: (data) => {
    const habit: Habit = {
      id: crypto.randomUUID(),
      user_id: '',
      created_at: new Date().toISOString(),
      archived: false,
      sort_order: get().habits.length,
      ...data,
    };
    const previousHabits = get().habits;
    set({ habits: [...previousHabits, habit] });

    dataHabits.createHabit(habit).catch((err) => {
      handleError(err, 'save');
      set({ habits: previousHabits });
    });

    return habit;
  },

  updateHabit: (id, data) => {
    const previousHabits = get().habits;
    set({
      habits: previousHabits.map((h) => (h.id === id ? { ...h, ...data } : h)),
    });

    dataHabits.updateHabit(id, data).catch((err) => {
      handleError(err, 'save');
      set({ habits: previousHabits });
    });
  },

  deleteHabit: (id) => {
    const previousHabits = get().habits;
    const previousCompletions = get().completions;
    const previousAllCompletions = get().allCompletions;
    const targetHabit = previousHabits.find((h) => h.id === id);

    // Ensure defaults are never re-seeded after a user intentionally deletes a habit
    if (typeof window !== 'undefined' && targetHabit?.user_id) {
      try {
        localStorage.setItem(`${DEFAULTS_SEEDED_PREFIX}${targetHabit.user_id}`, '1');
      } catch {}
    }

    set({
      habits: previousHabits.filter((h) => h.id !== id),
      completions: previousCompletions.filter((c) => c.habit_id !== id),
      allCompletions: previousAllCompletions.filter((c) => c.habit_id !== id),
    });

    dataHabits.deleteHabit(id).catch((err) => {
      handleError(err, 'save');
      set({
        habits: previousHabits,
        completions: previousCompletions,
        allCompletions: previousAllCompletions,
      });
    });
  },

  archiveHabit: (id) => {
    const previousHabits = get().habits;
    set({
      habits: previousHabits.filter((h) => h.id !== id),
    });

    dataHabits.archiveHabit(id).catch((err) => {
      handleError(err, 'save');
      set({ habits: previousHabits });
    });
  },

  reorderHabits: (orderedIds) => {
    const previousHabits = get().habits;
    const reordered: Habit[] = [];
    for (const id of orderedIds) {
      const h = previousHabits.find((h) => h.id === id);
      if (h) reordered.push(h);
    }
    for (const h of previousHabits) {
      if (!orderedIds.includes(h.id)) reordered.push(h);
    }
    set({ habits: reordered });

    dataHabits.reorderHabits(orderedIds).catch((err) => {
      handleError(err, 'save');
      set({ habits: previousHabits });
    });
  },

  toggleCompletion: (habitId, dateStr) => {
    const previousCompletions = get().completions;
    const previousAllCompletions = get().allCompletions;
    const checkSource =
      previousAllCompletions.length > 0 ? previousAllCompletions : previousCompletions;
    const isAlreadyDone = checkSource.some(
      (c) => c.habit_id === habitId && c.completed_date === dateStr
    );
    const isNowCompleted = !isAlreadyDone;

    const newRow: HabitCompletion | null = isNowCompleted
      ? { id: crypto.randomUUID(), user_id: '', habit_id: habitId, completed_date: dateStr }
      : null;
    const previousRow =
      checkSource.find((c) => c.habit_id === habitId && c.completed_date === dateStr) ?? null;
    const apply = (row: HabitCompletion | null) =>
      set((state) => {
        const shown = state.currentMonth;
        const inShownMonth = dateStr.startsWith(
          monthPrefix(shown.getFullYear(), shown.getMonth() + 1)
        );
        return {
          completions: inShownMonth
            ? withCompletion(state.completions, habitId, dateStr, row)
            : state.completions,
          allCompletions: withCompletion(state.allCompletions, habitId, dateStr, row),
        };
      });

    const key = `completion:${habitId}:${dateStr}`;
    const write = completionWrites.get(key) ?? {
      habitId,
      dateStr,
      row: previousRow,
      confirmed: previousRow,
      pending: 0,
      stamp: 0,
    };
    if (write.pending === 0) write.confirmed = previousRow;
    write.row = newRow;
    write.pending += 1;
    write.stamp = ++writeStamp;
    completionWrites.set(key, write);
    apply(newRow);

    enqueue(key, () =>
      newRow
        ? dataCompletions.insertCompletion(newRow)
        : dataCompletions.deleteCompletion(habitId, dateStr)
    )
      .then(() => {
        write.confirmed = newRow;
      })
      .catch((err) => handleError(err, 'save'))
      .finally(() => {
        write.pending -= 1;
        write.stamp = ++writeStamp;
        // Once nothing is queued, the screen must match what the server accepted
        if (write.pending === 0 && write.row !== write.confirmed) {
          write.row = write.confirmed;
          apply(write.confirmed);
        }
      });

    return isNowCompleted;
  },

  setMonthlyGoalText: (text) => {
    const { currentMonth, monthlyGoal } = get();
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth() + 1;
    const previousGoal = monthlyGoal;
    const updatedGoal: MonthlyGoal = {
      id: previousGoal?.id || crypto.randomUUID(),
      user_id: previousGoal?.user_id || '',
      year,
      month,
      goal_text: text,
      habit_targets: previousGoal?.habit_targets || {},
    };
    set({ monthlyGoal: updatedGoal });

    enqueue(`goal:${year}-${month}`, () =>
      dataGoals.upsertMonthlyGoal(year, month, { goal_text: text })
    ).catch((err) => {
      handleError(err, 'save');
      set({ monthlyGoal: previousGoal });
    });
  },

  setHabitTarget: (habitId, target) => {
    const { currentMonth, monthlyGoal } = get();
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth() + 1;
    const isShownMonth = () => {
      const shown = get().currentMonth;
      return shown.getFullYear() === year && shown.getMonth() + 1 === month;
    };
    const current = monthlyGoal?.year === year && monthlyGoal.month === month ? monthlyGoal : null;

    const key = `goal:${year}-${month}`;
    const write = goalWrites.get(key) ?? { pending: 0, confirmed: current };
    if (write.pending === 0) write.confirmed = current;
    write.pending += 1;
    goalWrites.set(key, write);

    set({
      monthlyGoal: {
        id: current?.id ?? '',
        user_id: current?.user_id ?? '',
        year,
        month,
        goal_text: current?.goal_text ?? '',
        habit_targets: { ...current?.habit_targets, [habitId]: target },
      },
    });

    enqueue(key, () => dataGoals.saveHabitTarget(year, month, habitId, target))
      .then((saved) => {
        write.confirmed = saved;
      })
      .catch((err) => handleError(err, 'save'))
      .finally(() => {
        write.pending -= 1;
        if (write.pending === 0 && isShownMonth()) set({ monthlyGoal: write.confirmed });
      });
  },

  setCurrentMonth: (date) => {
    set({ currentMonth: date });
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    get().loadCompletions(year, month);
    get().loadMonthlyGoal(year, month);
  },

  navigateMonth: (direction) => {
    const { currentMonth } = get();
    const newMonth =
      direction === 'prev'
        ? new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
        : new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
    get().setCurrentMonth(newMonth);
  },
}));
