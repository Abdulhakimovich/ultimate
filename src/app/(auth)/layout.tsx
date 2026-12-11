'use client';

import Link from 'next/link';
import { Calendar, LayoutGrid, Zap } from 'lucide-react';
import AuthHeaderNav from '@/components/auth/AuthHeaderNav';
import HudPanel from '@/components/ui/HudPanel';
import IconSquare from '@/components/ui/IconSquare';
import Logo from '@/components/ui/Logo';
import Segmented from '@/components/ui/Segmented';
import Tag from '@/components/ui/Tag';
import { useLanguageStore } from '@/store/languageStore';
import { useMounted } from '@/hooks/useMounted';
import { t, LANGUAGE_OPTIONS } from '@/lib/i18n';

/**
 * Auth shell:
 * - Desktop (>=1024px): Balanced 2-column grid (Electric Blue showcase + 440px chamfered auth card).
 * - Tablet/Phone (<1024px): Centered 440px chamfered auth card over full-screen grid + radial halo.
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

  const benefits = [
    { icon: Calendar, text: tr.auth.benefit1 },
    { icon: LayoutGrid, text: tr.auth.benefit2 },
    { icon: Zap, text: tr.auth.benefit3 },
  ];

  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-x-hidden">
      {/* Stronger radial electric halo near top center on auth screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[1080px] max-w-[140vw] h-[460px] opacity-85"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, var(--halo) 0%, transparent 72%)',
        }}
      />

      <AuthHeaderNav />

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 md:px-10 py-6 lg:py-10">
        <div className="w-full max-w-[440px] lg:max-w-[1060px] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_440px] gap-10 xl:gap-14 items-center">
          {/* Desktop Brand Showcase Column */}
          <section
            aria-label={tr.appName}
            className="hidden lg:flex flex-col justify-center space-y-7 pr-2"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-3 font-display text-xs font-semibold uppercase tracking-[0.16em] text-[var(--electric-text)]">
                <span
                  aria-hidden="true"
                  className="inline-block w-[24px] h-[2px] bg-[var(--electric-fill)]"
                  style={{ boxShadow: '0 0 10px var(--glow)' }}
                />
                <span>{tr.auth.tagline}</span>
              </div>

              <h2 className="font-display text-4xl xl:text-[44px] font-bold tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
                {tr.auth.heroTitle}
              </h2>

              <p className="text-base text-[var(--text-2)] leading-relaxed max-w-xl">
                {tr.auth.heroSubtitle}
              </p>
            </div>

            <div className="space-y-3">
              {benefits.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <HudPanel
                    key={idx}
                    className="p-4 flex items-center gap-3.5"
                    cornerTick={idx === 0}
                  >
                    <IconSquare size="md" active={idx === 0}>
                      <Icon size={17} />
                    </IconSquare>
                    <p className="text-sm font-medium text-[var(--text)] leading-snug">
                      {item.text}
                    </p>
                  </HudPanel>
                );
              })}
            </div>

            <blockquote className="border-l-2 border-[var(--electric)] bg-[var(--glow-soft)] px-4 py-3 text-sm text-[var(--text-2)] italic leading-relaxed">
              {tr.auth.quote}
            </blockquote>
          </section>

          {/* Primary Chamfered Auth Card + Language Switch Beneath */}
          <div className="w-full max-w-[440px] mx-auto space-y-4">
            <HudPanel chamfer="hero" glow innerClassName="p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] pb-5">
                <Link
                  href="/login"
                  className="inline-flex items-center focus-visible:outline-2 shrink-0"
                  aria-label={tr.appName}
                >
                  <Logo size="md" className="hidden sm:inline-flex" />
                  <Logo size="xs" className="sm:hidden" />
                </Link>

                <Tag variant="electric" className="shrink-0">
                  {tr.auth.systemTag}
                </Tag>
              </div>

              {children}
            </HudPanel>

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
        </div>
      </main>

      <footer className="relative z-10 px-4 pb-5 pt-2 text-center font-display text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
        {tr.appName} · {tr.appTagline}
      </footer>
    </div>
  );
}
