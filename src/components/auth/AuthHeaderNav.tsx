'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sun, Moon, LogOut } from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { useThemeStore } from '@/store/themeStore';
import { useHabitsStore } from '@/store/habitsStore';
import { usePlannerStore } from '@/store/plannerStore';
import { createClient } from '@/lib/supabase/client';
import { LANGUAGE_OPTIONS, t } from '@/lib/i18n';
import { useMounted } from '@/hooks/useMounted';
import Segmented from '@/components/ui/Segmented';

/**
 * Top bar on Auth pages:
 * grouped RU/EN/UZ language switcher + theme toggle top-right,
 * and sign-out trigger top-left when an existing session is detected.
 */
export default function AuthHeaderNav() {
  const router = useRouter();
  const mounted = useMounted();
  const [hasSession, setHasSession] = useState(false);

  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) setHasSession(true);
      });
    } catch {
      // Supabase unconfigured or offline
    }
  }, []);

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Sign out error:', err);
    }
    useHabitsStore.setState({
      habits: [],
      completions: [],
      allCompletions: [],
      monthlyGoal: null,
      isLoading: true,
    });
    usePlannerStore.setState({
      tasksByDate: {},
      entriesByDate: {},
      isLoading: true,
    });
    setHasSession(false);
    router.push('/login');
  };

  const displayLang = mounted ? language : 'ru';
  const tr = t(displayLang);

  return (
    <header className="w-full max-w-[1200px] mx-auto flex items-center justify-between gap-2 px-4 md:px-10 pt-4 sm:pt-5 relative z-20">
      <div className="min-w-0">
        {hasSession && (
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[40px] items-center gap-2 border border-[var(--line-strong)] bg-[var(--panel)] px-3 text-xs font-display font-semibold uppercase tracking-[0.06em] text-[var(--text-2)] hover:border-[var(--electric)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <LogOut size={14} />
            <span>{tr.ui.signOut}</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Segmented
          size="sm"
          ariaLabel={tr.ui.language}
          value={displayLang}
          onChange={(lang) => setLanguage(lang)}
          options={LANGUAGE_OPTIONS.map((opt) => ({
            value: opt.code,
            label: opt.label,
          }))}
        />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            mounted
              ? theme === 'dark'
                ? tr.ui.themeLight
                : tr.ui.themeDark
              : tr.ui.theme
          }
          className="inline-flex min-w-[40px] min-h-[40px] items-center justify-center border border-[var(--line-strong)] bg-[var(--panel)] text-[var(--text-2)] hover:border-[var(--electric)] hover:text-[var(--text)] transition-colors cursor-pointer"
        >
          <Sun size={16} className="hidden [[data-theme=dark]_&]:block" aria-hidden="true" />
          <Moon size={16} className="block [[data-theme=dark]_&]:hidden" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
