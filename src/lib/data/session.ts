import type { createClient } from '@/lib/supabase/client';

/** Id of the signed-in user, needed to name the conflict target of an upsert. */
export async function getUserId(supabase: ReturnType<typeof createClient>): Promise<string> {
  const { data: { session }, error } = await supabase.auth.getSession();
  // An offline token refresh is a network problem, not a sign-out
  if (error) throw error;
  if (!session) throw new Error('Auth session missing');
  return session.user.id;
}
