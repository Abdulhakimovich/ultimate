'use client';

import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { useThemeStore, type Theme } from '@/store/themeStore';
import { useLanguageStore, hydrateLanguage } from '@/store/languageStore';
import { useProfileStore } from '@/store/profileStore';
import { getProfile, updateProfile } from '@/lib/data/profile';
import { useFeedbackStore } from '@/store/feedbackStore';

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

    // After mount, load profile preferences without overriding explicit theme choice
    getProfile()
      .then((profile) => {
        if (!profile) return;
        useProfileStore.getState().setProfile(profile);
        let storedPref: string | null = null;
        try {
          storedPref = localStorage.getItem('ult_theme');
        } catch {}

        // If user explicitly chose dark/light on this browser, keep it and sync DB if needed.
        // If no local choice exists yet, keep light default rather than applying legacy DB 'dark'.
        if (storedPref === 'dark' || storedPref === 'light') {
          if (profile.theme !== storedPref) {
            updateProfile({ theme: storedPref }).catch(() => {});
          }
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
        if (pref === 'system') {
          hydrateTheme(e.matches ? 'dark' : 'light', 'system');
        }
      } catch {}
    };
    media.addEventListener('change', handleOsThemeChange);
    return () => media.removeEventListener('change', handleOsThemeChange);
  }, [hydrateTheme]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
