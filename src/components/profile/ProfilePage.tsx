'use client';

import { useState, useEffect, useMemo } from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { AlertCircle, RefreshCw, LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useProfileStore } from '@/store/profileStore';
import { useLanguageStore } from '@/store/languageStore';
import { useSignOut } from '@/hooks/useSignOut';
import { t } from '@/lib/i18n';
import Skeleton from '@/components/ui/Skeleton';
import HudPanel from '@/components/ui/HudPanel';
import IconSquare from '@/components/ui/IconSquare';
import Button from '@/components/ui/Button';
import { getAllHabits } from '@/lib/data/habits';
import { getAllCompletions } from '@/lib/data/completions';
import { computeStreaks, computeThisMonthRate, type HabitStats } from '@/lib/stats';
import type { Habit, HabitCompletion } from '@/lib/types';

import ProfileHeader from './ProfileHeader';
import ProgressSection from './ProgressSection';
import PersonalInfoSection from './PersonalInfoSection';
import PreferencesSection from './PreferencesSection';
import SecuritySection from './SecuritySection';
import DataSection from './DataSection';
import DangerSection from './DangerSection';

/**
 * Main Profile settings view combining HUD sections inside a clean centered max-w-3xl column.
 */
export default function ProfilePage() {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const profile = useProfileStore((s) => s.profile);
  const profileLoading = useProfileStore((s) => s.loading);
  const loadProfile = useProfileStore((s) => s.loadProfile);
  const signOut = useSignOut();

  const [authUser, setAuthUser] = useState<SupabaseUser | null>(null);
  const [localHabits, setLocalHabits] = useState<Habit[]>([]);
  const [localCompletions, setLocalCompletions] = useState<HabitCompletion[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth
        .getUser()
        .then(({ data }) => {
          if (data?.user) setAuthUser(data.user);
        })
        .catch(() => {});
    } catch {}
  }, []);

  // Once per visit: a failed load shows the retry panel instead of looping
  useEffect(() => {
    if (!useProfileStore.getState().profile) loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    let isMounted = true;
    async function loadStatsData() {
      setDataLoading(true);
      try {
        const [h, c] = await Promise.all([getAllHabits(), getAllCompletions()]);
        if (!isMounted) return;
        setLocalHabits(h);
        setLocalCompletions(c);
      } catch (err) {
        console.error('Failed to load profile stats data:', err);
      } finally {
        if (isMounted) setDataLoading(false);
      }
    }

    loadStatsData();
    return () => {
      isMounted = false;
    };
  }, []);

  const stats: HabitStats = useMemo(() => {
    const active = localHabits.filter((h) => !h.archived);
    const streaks = computeStreaks(localCompletions);
    const rate = computeThisMonthRate(localCompletions, active);
    return {
      activeHabits: active.length,
      totalCompletions: localCompletions.length,
      currentStreak: streaks.currentStreak,
      bestStreak: streaks.bestStreak,
      completionRate: rate,
    };
  }, [localHabits, localCompletions]);

  if (profileLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-8">
        <HudPanel className="p-6 flex items-center gap-5">
          <Skeleton width="72px" height="72px" />
          <div className="space-y-2.5 flex-1">
            <Skeleton width="42%" height="22px" />
            <Skeleton width="60%" height="14px" />
          </div>
        </HudPanel>
        <ProgressSection stats={null} loading={true} />
        <Skeleton height={140} />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-md mx-auto py-12">
        <HudPanel className="p-6 text-center space-y-4">
          <div className="flex justify-center">
            <IconSquare size="lg">
              <AlertCircle size={20} />
            </IconSquare>
          </div>
          <div className="space-y-1">
            <h2 className="font-display font-bold text-base text-[var(--text)]">
              {tr.profile.profileLoadError}
            </h2>
            <p className="text-xs text-[var(--text-2)]">
              {tr.profile.profileLoadErrorDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              variant="primary"
              size="sm"
              onClick={() => loadProfile()}
              leftIcon={<RefreshCw size={14} />}
            >
              {tr.profile.retryLoad}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => signOut()}
              leftIcon={<LogOut size={14} />}
            >
              {tr.ui.signOut}
            </Button>
          </div>
        </HudPanel>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-8">
      <ProfileHeader
        profile={profile}
        email={authUser?.email || null}
        currentStreak={stats.currentStreak}
      />

      <ProgressSection stats={stats} loading={dataLoading} />

      <PersonalInfoSection />

      <PreferencesSection />

      <SecuritySection user={authUser} />

      <DataSection />

      <DangerSection email={authUser?.email || null} />
    </div>
  );
}
