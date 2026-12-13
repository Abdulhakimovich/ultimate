import { createClient } from '@/lib/supabase/client';
import { getUserId } from '@/lib/data/session';
import type { DailyEntry } from '@/lib/types';

export async function getEntriesForRange(startDate: string, endDate: string): Promise<DailyEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('daily_entries')
    .select('*')
    .gte('day_date', startDate)
    .lte('day_date', endDate);

  if (error) throw error;
  return (data || []) as DailyEntry[];
}

export async function getAllEntries(): Promise<DailyEntry[]> {
  const supabase = createClient();
  const PAGE_SIZE = 1000;
  let all: DailyEntry[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('daily_entries')
      .select('*')
      .order('day_date', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;
    all = all.concat(
      data.map((d) => ({
        id: d.id,
        user_id: d.user_id,
        day_date: d.day_date,
        notes: d.notes || ['', '', '', ''],
        improvements: d.improvements || ['', '', '', ''],
        gratitude: d.gratitude || ['', '', '', ''],
      })) as DailyEntry[]
    );
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

/**
 * Creates or updates the day's row in a single statement, writing only the given
 * fields, so that two quick saves cannot collide or overwrite each other.
 */
export async function upsertDailyEntry(
  dayDate: string,
  data: Partial<Pick<DailyEntry, 'notes' | 'improvements' | 'gratitude'>>
): Promise<void> {
  const supabase = createClient();
  const user_id = await getUserId(supabase);
  const { error } = await supabase
    .from('daily_entries')
    .upsert({ user_id, day_date: dayDate, ...data }, { onConflict: 'user_id,day_date' });

  if (error) throw error;
}
