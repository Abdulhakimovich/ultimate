import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/lib/types';

export async function getProfile(): Promise<Profile | null> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.from('profiles').select('*').maybeSingle();
    if (error) {
      console.error('Failed to get profile:', error);
      return null;
    }
    return data as Profile | null;
  } catch (err) {
    console.warn('Could not initialize Supabase client in getProfile:', err);
    return null;
  }
}

/** Returns false when nobody is signed in, so nothing was saved. */
export async function updateProfile(updates: Partial<Profile>): Promise<boolean> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id);

  if (error) {
    console.error('Failed to update profile:', error);
    throw error;
  }
  return true;
}
