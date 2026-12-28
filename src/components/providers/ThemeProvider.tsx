'use client';

import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { useThemeStore, type Theme } from '@/store/themeStore';
import { useLanguageStore, hydrateLanguage, PENDING_LANGUAGE_KEY } from '@/store/languageStore';
import { useProfileStore } from '@/store/profileStore';
import { updateProfile } from '@/lib/data/profile';
import { createClient } from '@/lib/supabase/client';
import type { Language } from '@/lib/i18n';
import { useFeedbackStore } from '@/store/feedbackStore';

function isLanguage(value: unknown): value is Language {
  return value === 'ru' || value === 'en' || value === 'uz';
}

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Loads the signed-in account's profile and applies its saved preferences. */
async function applyAccountPreferences() {
  await useProfileStore.getState().loadProfile();
  const profile = useProfileStore.getState().profile;
  if (!profile) return;

  // A theme chosen on this browser wins. With no local choice the light default
  // stays, rather than applying a legacy 'dark' value from the database.
  const storedTheme = readStored('ult_theme');
  if ((storedTheme === 'dark' || storedTheme === 'light') && profile.theme !== storedTheme) {
    updateProfile({ theme: storedTheme }).catch(() => {});
  }

  // A language picked on the sign-in screen wins over the account's older value
  const pendingLanguage = readStored(PENDING_LANGUAGE_KEY);
  if (isLanguage(pendingLanguage)) {
    useLanguageStore.getState().setLanguage(pendingLanguage);
  } else if (isLanguage(profile.language)) {
    useLanguageStore.setState({ language: profile.language });
    document.documentElement.lang = profile.language;
    try {
      localStorage.setItem('ult_language', profile.language);
    } catch {}
  }

  // setState, not the setters: these values come from the database already
  const { sound_enabled: sound, haptics_enabled: haptics } = profile;
  if (typeof sound === 'boolean') {
    useFeedbackStore.setState({ soundEnabled: sound });
    try {
      localStorage.setItem('ht_sound_enabled', String(sound));
    } catch {}
  }
  if (typeof haptics === 'boolean') {
    useFeedbackStore.setState({ hapticsEnabled: haptics });
    try {
      localStorage.setItem('ht_haptics_enabled', String(haptics));
    } catch {}
  }
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const hydrateTheme = useThemeStore((s) => s.hydrateTheme);

  useEffect(() => {
    let resolvedTheme: Theme = 'light';
    let choiceMode: 'dark' | 'light' | 'system' = 'light';
    try {
      const saved = localStorage.getItem('ult_theme');
      if (saved === 'dark' || saved === 'light') {
        resolvedTheme = saved;
        choiceMode = saved;
      } else if (saved === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        resolvedTheme = prefersDark ? 'dark' : 'light';
        choiceMode = 'system';
      } else {
        resolvedTheme = 'light';
        choiceMode = 'light';
      }
    } catch {
      resolvedTheme = 'light';
      choiceMode = 'light';
    }

    hydrateTheme(resolvedTheme, choiceMode);
    hydrateLanguage();

    // Covers both a page load and signing in without one
    let appliedFor: string | null = null;
    let unsubscribe: (() => void) | undefined;
    try {
      const { data } = createClient().auth.onAuthStateChange((_event, session) => {
        const userId = session?.user.id ?? null;
        if (userId === appliedFor) return;
        appliedFor = userId;
        // Deferred: Supabase calls made inside this callback can deadlock
        if (userId) setTimeout(() => void applyAccountPreferences(), 0);
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      // Supabase is not configured
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOsThemeChange = (e: MediaQueryListEvent) => {
      try {
        const pref = localStorage.getItem('ult_theme');
        if (pref === 'system') {
          hydrateTheme(e.matches ? 'dark' : 'light', 'system');
        }
      } catch {}
    };
    media.addEventListener('change', handleOsThemeChange);
    return () => {
      unsubscribe?.();
      media.removeEventListener('change', handleOsThemeChange);
    };
  }, [hydrateTheme]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
