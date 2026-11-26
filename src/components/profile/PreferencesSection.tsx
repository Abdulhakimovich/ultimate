'use client';

import { useState } from 'react';
import { Sliders, Sun, Moon, Monitor } from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { useThemeStore } from '@/store/themeStore';
import { useFeedbackStore } from '@/store/feedbackStore';
import { useMounted } from '@/hooks/useMounted';
import { playCheckSound } from '@/lib/feedback';
import { t, LANGUAGE_OPTIONS, type Language } from '@/lib/i18n';
import HudPanel from '@/components/ui/HudPanel';
import Segmented from '@/components/ui/Segmented';
import Toggle from '@/components/ui/Toggle';

type ThemeChoice = 'light' | 'dark' | 'system';

/**
 * Preferences HUD panel:
 * Theme Segmented (light / dark / system), Language Segmented (RU / EN / UZ),
 * and accessible sharp Toggles for sound effects and haptics.
 */
export default function PreferencesSection() {
  const mounted = useMounted();
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  const soundEnabled = useFeedbackStore((s) => s.soundEnabled);
  const toggleSound = useFeedbackStore((s) => s.toggleSound);

  const hapticsEnabled = useFeedbackStore((s) => s.hapticsEnabled);
  const toggleHaptics = useFeedbackStore((s) => s.toggleHaptics);

  const tr = t(language);

  const [themePref, setThemePref] = useState<ThemeChoice>(() => {
    if (typeof window === 'undefined') return 'dark';
    const stored = localStorage.getItem('ult_theme');
    if (stored === 'system') return 'system';
    return stored === 'light' ? 'light' : 'dark';
  });

  const activeThemeChoice: ThemeChoice = mounted
    ? themePref === 'system'
      ? 'system'
      : theme
    : 'dark';

  const handleThemeChange = (choice: ThemeChoice) => {
    setThemePref(choice);
    if (choice === 'system') {
      const resolved = window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
      setTheme(resolved);
      try {
        localStorage.setItem('ult_theme', 'system');
      } catch {}
    } else {
      setTheme(choice);
    }
  };

  const handleSoundToggle = () => {
    toggleSound();
    if (!soundEnabled) {
      setTimeout(() => playCheckSound(), 50);
    }
  };

  return (
    <HudPanel className="p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-2.5">
        <Sliders size={16} className="text-[var(--electric-text)]" />
        <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
          {tr.profile.preferencesTitle}
        </h2>
      </div>

      <div className="divide-y divide-[var(--line)]">
        {/* Theme Segmented: Light / Dark / System */}
        <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="block text-sm font-semibold text-[var(--text)]">
              {tr.ui.theme}
            </span>
            <span className="block text-xs text-[var(--text-2)] mt-0.5">
              {activeThemeChoice === 'system'
                ? tr.ui.themeSystem
                : activeThemeChoice === 'dark'
                  ? tr.ui.themeDark
                  : tr.ui.themeLight}
            </span>
          </div>

          <Segmented<ThemeChoice>
            size="sm"
            value={activeThemeChoice}
            onChange={handleThemeChange}
            ariaLabel={tr.ui.theme}
            className="w-full sm:w-auto"
            options={[
              {
                value: 'light',
                label: tr.ui.themeLight.split(' ')[0],
                icon: <Sun size={13} />,
              },
              {
                value: 'dark',
                label: tr.ui.themeDark.split(' ')[0],
                icon: <Moon size={13} />,
              },
              {
                value: 'system',
                label: tr.ui.themeSystem,
                icon: <Monitor size={13} />,
              },
            ]}
          />
        </div>

        {/* Language Segmented: RU / EN / UZ */}
        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="block text-sm font-semibold text-[var(--text)]">
              {tr.ui.language}
            </span>
            <span className="block text-xs text-[var(--text-2)] mt-0.5">
              {LANGUAGE_OPTIONS.find((l) => l.code === language)?.fullLabel}
            </span>
          </div>

          <Segmented<Language>
            size="sm"
            value={language}
            onChange={(val) => setLanguage(val)}
            ariaLabel={tr.ui.language}
            className="w-full sm:w-auto"
            options={LANGUAGE_OPTIONS.map((opt) => ({
              value: opt.code,
              label: opt.label,
            }))}
          />
        </div>

        {/* Sound Effects Toggle */}
        <div className="py-4">
          <Toggle
            checked={soundEnabled}
            onChange={handleSoundToggle}
            label={tr.profile.sound}
            description={tr.profile.soundDesc}
          />
        </div>

        {/* Haptics Toggle */}
        <div className="pt-4">
          <Toggle
            checked={hapticsEnabled}
            onChange={() => toggleHaptics()}
            label={tr.profile.haptics}
            description={tr.profile.hapticsDesc}
          />
        </div>
      </div>
    </HudPanel>
  );
}
