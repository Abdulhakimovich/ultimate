'use client';

import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { useThemeStore, type Theme } from '@/store/themeStore';
import { useLanguageStore, hydrateLanguage } from '@/store/languageStore';
import { useProfileStore } from '@/store/profileStore';
import { getProfile } from '@/lib/data/profile';
import { useFeedbackStore } from '@/store/feedbackStore';

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const hydrateTheme = useThemeStore((s) => s.hydrateTheme);

  useEffect(() => {
    let resolvedTheme: Theme = 'dark';
    let choiceMode: 'dark' | 'light' | 'system' = 'dark';
    try {
      const saved = localStorage.getItem('ult_theme');
      if (saved === 'dark' || saved === 'light') {
        resolvedTheme = saved;
        choiceMode = saved;
      } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        resolvedTheme = prefersDark ? 'dark' : 'light';
        choiceMode = saved === 'system' ? 'system' : resolvedTheme;
      }
    } catch {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      resolvedTheme = prefersDark ? 'dark' : 'light';
      choiceMode = resolvedTheme;
    }

    hydrateTheme(resolvedTheme, choiceMode);
    hydrateLanguage();

    // After mount, check if signed-in profile has saved preferences
    getProfile()
      .then((profile) => {
        if (!profile) return;
        useProfileStore.getState().setProfile(profile);
        // Only override local preference with profile theme if user hasn't explicitly set 'system'
        let storedPref: string | null = null;
        try {
          storedPref = localStorage.getItem('ult_theme');
        } catch {}

        if (storedPref !== 'system' && profile.theme && (profile.theme === 'dark' || profile.theme === 'light')) {
          hydrateTheme(profile.theme);
          try {
            localStorage.setItem('ult_theme', profile.theme);
          } catch {}
        }
        if (profile.language && ['ru', 'en', 'uz'].includes(profile.language)) {
          useLanguageStore.setState({ language: profile.language });
          document.documentElement.lang = profile.language;
          try {
            localStorage.setItem('ult_language', profile.language);
          } catch {}
        }
        if (typeof profile.sound_enabled === 'boolean') {
          useFeedbackStore.getState().setSoundEnabled(profile.sound_enabled);
        }
        if (typeof profile.haptics_enabled === 'boolean') {
          useFeedbackStore.getState().setHapticsEnabled(profile.haptics_enabled);
        }
      })
      .catch(() => {
        // Not signed in or offline
      });

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOsThemeChange = (e: MediaQueryListEvent) => {
      try {
        const pref = localStorage.getItem('ult_theme');
        if (!pref || pref === 'system') {
          hydrateTheme(e.matches ? 'dark' : 'light', 'system');
        }
      } catch {}
    };
    media.addEventListener('change', handleOsThemeChange);
    return () => media.removeEventListener('change', handleOsThemeChange);
  }, [hydrateTheme]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
