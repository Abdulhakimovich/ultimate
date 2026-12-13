import { createClient } from '@/lib/supabase/client';
import { getUserId } from '@/lib/data/session';
import type { MonthlyGoal } from '@/lib/types';

export async function getMonthlyGoal(year: number, month: number): Promise<MonthlyGoal | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('monthly_goals')
    .select('*')
    .eq('year', year)
    .eq('month', month)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    user_id: data.user_id,
    year: data.year,
    month: data.month,
    goal_text: data.goal_text || '',
    habit_targets: data.habit_targets || {},
  } as MonthlyGoal;
}

export async function getAllGoals(): Promise<MonthlyGoal[]> {
  const supabase = createClient();
  const PAGE_SIZE = 1000;
  let all: MonthlyGoal[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('monthly_goals')
      .select('*')
      .order('year', { ascending: true })
      .order('month', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;
    all = all.concat(
      data.map((d) => ({
        id: d.id,
        user_id: d.user_id,
        year: d.year,
        month: d.month,
        goal_text: d.goal_text || '',
        habit_targets: d.habit_targets || {},
      })) as MonthlyGoal[]
    );
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

export async function upsertMonthlyGoal(
  year: number,
  month: number,
  data: Partial<Pick<MonthlyGoal, 'goal_text' | 'habit_targets'>>
): Promise<void> {
  const supabase = createClient();
  const user_id = await getUserId(supabase);
  const { error } = await supabase
    .from('monthly_goals')
    .upsert({ user_id, year, month, ...data }, { onConflict: 'user_id,year,month' });

  if (error) throw error;
}

/**
 * Sets one habit's target and keeps the month's other targets.
 * Reads the stored row first: the caller may not have this month loaded.
 */
export async function saveHabitTarget(
  year: number,
  month: number,
  habitId: string,
  target: number
): Promise<MonthlyGoal> {
  const existing = await getMonthlyGoal(year, month);
  const habit_targets = { ...existing?.habit_targets, [habitId]: target };
  await upsertMonthlyGoal(year, month, { habit_targets });
  return {
    id: existing?.id ?? '',
    user_id: existing?.user_id ?? '',
    year,
    month,
    goal_text: existing?.goal_text ?? '',
    habit_targets,
  };
}
