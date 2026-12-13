import { createClient } from '@/lib/supabase/client';
import { getUserId } from '@/lib/data/session';
import type { HabitCompletion } from '@/lib/types';

export async function getAllCompletions(): Promise<HabitCompletion[]> {
  const supabase = createClient();
  const PAGE_SIZE = 1000;
  let all: HabitCompletion[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('habit_completions')
      .select('*')
      // A stable order, so that pages neither overlap nor skip rows
      .order('completed_date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;
    all = all.concat(data as HabitCompletion[]);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

export async function insertCompletion(completion: HabitCompletion): Promise<void> {
  const supabase = createClient();
  const user_id = await getUserId(supabase);
  // Already recorded (another tab or device) counts as success
  const { error } = await supabase.from('habit_completions').upsert(
    {
      id: completion.id,
      user_id,
      habit_id: completion.habit_id,
      completed_date: completion.completed_date,
    },
    { onConflict: 'user_id,habit_id,completed_date', ignoreDuplicates: true }
  );

  if (error) throw error;
}

export async function deleteCompletion(habitId: string, completedDate: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('habit_completions')
    .delete()
    .eq('habit_id', habitId)
    .eq('completed_date', completedDate);

  if (error) throw error;
}
