'use client';

import Link from 'next/link';
import AuthHeaderNav from '@/components/auth/AuthHeaderNav';
import HudPanel from '@/components/ui/HudPanel';
import Logo from '@/components/ui/Logo';
import Segmented from '@/components/ui/Segmented';
import { useLanguageStore } from '@/store/languageStore';
import { useMounted } from '@/hooks/useMounted';
import { LANGUAGE_OPTIONS, t } from '@/lib/i18n';

/**
 * Centered 440px chamfered auth card over full-screen grid + strong top radial halo,
 * theme switch top-right, and language switch below the card.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const mounted = useMounted();
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  const displayLanguage = mounted ? language : 'ru';
  const tr = t(displayLanguage);

  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-x-hidden">
      {/* Stronger radial electric halo near top center on auth screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[960px] max-w-[140vw] h-[440px] opacity-80"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, var(--halo) 0%, transparent 72%)',
        }}
      />

      <AuthHeaderNav />

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-[440px] space-y-5">
          <HudPanel chamfer="hero" glow innerClassName="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-5">
              <Link
                href="/login"
                className="inline-flex items-center focus-visible:outline-2"
                aria-label={tr.appName}
              >
                <Logo size="md" priority />
              </Link>
            </div>

            {children}
          </HudPanel>

          {/* Language Switch below panel */}
          <div className="flex justify-center">
            <Segmented
              size="sm"
              ariaLabel={tr.ui.language}
              value={displayLanguage}
              onChange={(lang) => setLanguage(lang)}
              options={LANGUAGE_OPTIONS.map((opt) => ({
                value: opt.code,
                label: opt.label,
              }))}
            />
          </div>
        </div>
      </main>

      <div className="h-4" aria-hidden="true" />
    </div>
  );
}
