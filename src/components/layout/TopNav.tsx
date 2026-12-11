'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Calendar,
  LayoutGrid,
  BarChart3,
  BookOpen,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  LogOut,
  User,
  ChevronDown,
} from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { useThemeStore } from '@/store/themeStore';
import { useFeedbackStore } from '@/store/feedbackStore';
import { useProfileStore } from '@/store/profileStore';
import { useSignOut } from '@/hooks/useSignOut';
import { createClient } from '@/lib/supabase/client';
import { playCheckSound } from '@/lib/feedback';
import { t, LANGUAGE_OPTIONS } from '@/lib/i18n';
import Logo from '@/components/ui/Logo';
import { useMounted } from '@/hooks/useMounted';

function getInitials(displayName?: string | null, email?: string | null): string {
  const source = (displayName || '').trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return 'U';
}

/**
 * Top navigation bar (desktop) + fixed 76px 4-tab bottom bar (phone <768px).
 */
export default function TopNav() {
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const mounted = useMounted();
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const soundEnabled = useFeedbackStore((s) => s.soundEnabled);
  const toggleSound = useFeedbackStore((s) => s.toggleSound);
  const profile = useProfileStore((s) => s.profile);
  const signOut = useSignOut();

  const displayLanguage = mounted ? language : 'ru';
  const tr = t(displayLanguage);

  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth
        .getUser()
        .then(({ data }) => {
          if (data?.user?.email) setUserEmail(data.user.email);
        })
        .catch(() => {});
    } catch {}

    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleToggleSound = () => {
    toggleSound();
    if (!soundEnabled) {
      setTimeout(() => playCheckSound(), 50);
    }
  };

  const handleSignOut = async () => {
    setDropdownOpen(false);
    await signOut();
  };

  const navItems = [
    { href: '/planner', label: tr.navShort.planner, icon: LayoutGrid },
    { href: '/tracker', label: tr.navShort.tracker, icon: Calendar },
    { href: '/analytics', label: tr.navShort.analytics, icon: BarChart3 },
    { href: '/instruction', label: tr.navShort.guide, icon: BookOpen },
  ];

  const initials = mounted ? getInitials(profile?.display_name, userEmail) : 'U';
  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === displayLanguage) ?? LANGUAGE_OPTIONS[0];

  return (
    <>
      <header
        className="sticky top-0 z-40 h-16 border-b border-[var(--line)] backdrop-blur-md no-print"
        style={{ background: 'var(--nav)' }}
      >
        <div className="mx-auto flex h-full w-full max-w-[1360px] items-center justify-between gap-3 px-4 md:px-10">
          {/* Brand + Desktop Links */}
          <div className="flex h-full items-center gap-6 lg:gap-8 min-w-0">
            <Link
              href="/planner"
              className="group shrink-0 inline-flex items-center focus-visible:outline-2"
              aria-label={tr.appName}
            >
              <Logo size="sm" className="hidden sm:inline-flex" />
              <Logo variant="mark" size="sm" className="sm:hidden" />
            </Link>

            <nav
              aria-label="Primary"
              className="hidden md:flex h-full items-stretch gap-1"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={[
                      'relative inline-flex items-center gap-2 px-3.5 lg:px-4 h-full border-b-2 transition-colors whitespace-nowrap',
                      'font-display text-xs font-semibold uppercase tracking-[0.1em]',
                      isActive
                        ? 'border-[var(--electric)] text-[var(--text)] bg-gradient-to-t from-[var(--glow-soft)] to-transparent'
                        : 'border-transparent text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--raised)]/40',
                    ].join(' ')}
                  >
                    <Icon
                      size={15}
                      className={
                        isActive ? 'text-[var(--electric-text)]' : 'text-[var(--muted)]'
                      }
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Controls: EN/RU/UZ, Theme, Sound, Avatar */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Wide desktop inline EN / RU / UZ switch */}
            <div
              className="hidden xl:inline-flex items-stretch border border-[var(--line-strong)] bg-[var(--raised)] p-0.5"
              role="group"
              aria-label={tr.ui.language}
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = displayLanguage === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLanguage(opt.code)}
                    className={[
                      'min-w-[36px] min-h-[34px] px-2 font-display text-xs font-bold uppercase tracking-[0.06em] transition-colors cursor-pointer',
                      active
                        ? 'bg-[var(--electric-fill)] text-[var(--on-electric)]'
                        : 'text-[var(--text-2)] hover:text-[var(--text)]',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Compact dropdown EN / RU / UZ on mobile, tablet & small desktop */}
            <div ref={langRef} className="relative xl:hidden">
              <button
                type="button"
                onClick={() => setLangOpen((v) => !v)}
                aria-expanded={langOpen}
                aria-label={tr.ui.language}
                className="inline-flex min-h-[40px] sm:min-h-[38px] items-center gap-1 border border-[var(--line-strong)] bg-[var(--raised)] px-2.5 font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--text)] hover:border-[var(--electric)] transition-colors cursor-pointer"
              >
                <span>{currentLangOption.label}</span>
                <ChevronDown size={13} className="text-[var(--muted)]" />
              </button>

              {langOpen && (
                <div className="hud-panel absolute right-0 top-full mt-1.5 w-36 bg-[var(--panel)] border border-[var(--line-strong)] z-50 shadow-xl">
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = displayLanguage === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          setLanguage(opt.code);
                          setLangOpen(false);
                        }}
                        className={[
                          'flex w-full min-h-[40px] items-center justify-between px-3 py-2 text-xs font-medium cursor-pointer transition-colors',
                          active
                            ? 'bg-[var(--glow-soft)] text-[var(--electric-text)] font-semibold'
                            : 'text-[var(--text-2)] hover:bg-[var(--raised)] hover:text-[var(--text)]',
                        ].join(' ')}
                      >
                        <span>{opt.fullLabel}</span>
                        <span className="font-display text-xs font-bold uppercase">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Theme toggle (CSS-driven SVG swap eliminates SSR flash) */}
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
              className="inline-flex min-w-[40px] min-h-[40px] sm:min-w-[38px] sm:min-h-[38px] items-center justify-center border border-[var(--line-strong)] bg-[var(--raised)] text-[var(--text-2)] hover:border-[var(--electric)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <Sun
                size={16}
                className="hidden [[data-theme=dark]_&]:block"
                aria-hidden="true"
              />
              <Moon
                size={16}
                className="block [[data-theme=dark]_&]:hidden"
                aria-hidden="true"
              />
            </button>

            {/* Sound toggle */}
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={tr.profile.sound}
              aria-pressed={mounted ? soundEnabled : false}
              className={[
                'inline-flex min-w-[40px] min-h-[40px] sm:min-w-[38px] sm:min-h-[38px] items-center justify-center border transition-colors cursor-pointer',
                mounted && soundEnabled
                  ? 'border-[var(--electric)] bg-[var(--glow-soft)] text-[var(--electric-text)]'
                  : 'border-[var(--line-strong)] bg-[var(--raised)] text-[var(--muted)] hover:border-[var(--electric)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              {mounted && soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>

            {/* User Avatar Square & Dropdown */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                aria-expanded={dropdownOpen}
                aria-label={tr.nav.profile}
                className="inline-flex min-w-[40px] min-h-[40px] sm:min-w-[38px] sm:min-h-[38px] items-center justify-center bg-[var(--electric-fill)] border border-[var(--electric)] text-[var(--on-electric)] font-display text-xs font-bold tracking-[0.06em] hover:brightness-110 transition-all cursor-pointer"
                style={{ boxShadow: '0 0 12px var(--glow-soft)' }}
              >
                {initials}
              </button>

              {dropdownOpen && (
                <div className="hud-panel absolute right-0 top-full mt-1.5 w-56 bg-[var(--panel)] border border-[var(--line-strong)] z-50 shadow-2xl">
                  <div className="border-b border-[var(--line)] px-3.5 py-2.5">
                    <p
                      className="truncate font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--text)]"
                      title={profile?.display_name || tr.nav.profile}
                    >
                      {profile?.display_name || tr.nav.profile}
                    </p>
                    {userEmail && (
                      <p
                        className="truncate text-xs text-[var(--muted)] mt-0.5"
                        title={userEmail}
                      >
                        {userEmail}
                      </p>
                    )}
                  </div>

                  <div className="py-1">
                    <Link
                      href="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex min-h-[42px] items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[var(--text-2)] hover:bg-[var(--raised)] hover:text-[var(--text)] transition-colors"
                    >
                      <User size={15} className="text-[var(--electric-text)]" />
                      <span>{tr.nav.profile}</span>
                    </Link>

                    <Link
                      href="/instruction"
                      onClick={() => setDropdownOpen(false)}
                      className="flex min-h-[42px] items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[var(--text-2)] hover:bg-[var(--raised)] hover:text-[var(--text)] transition-colors"
                    >
                      <BookOpen size={15} className="text-[var(--electric-text)]" />
                      <span>{tr.nav.instruction}</span>
                    </Link>
                  </div>

                  <div className="border-t border-[var(--line)] py-1">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full min-h-[42px] items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[var(--text-2)] hover:bg-[var(--raised)] hover:text-[var(--text)] transition-colors cursor-pointer"
                    >
                      <LogOut size={15} />
                      <span>{tr.ui.signOut}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Phone Bottom Tab Bar (<768px): 76px fixed HUD rail */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid h-[76px] grid-cols-4 border-t border-[var(--line-strong)] bg-[var(--panel)]/95 backdrop-blur-md no-print pb-[env(safe-area-inset-bottom)]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                'relative flex flex-col items-center justify-center gap-1 px-1 transition-colors',
                isActive
                  ? 'text-[var(--electric-text)] bg-gradient-to-b from-[var(--glow-soft)] to-transparent'
                  : 'text-[var(--text-2)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-px left-[20%] right-[20%] h-[2px] bg-[var(--electric-fill)]"
                  style={{ boxShadow: '0 0 12px var(--glow)' }}
                />
              )}
              <Icon size={21} strokeWidth={1.9} />
              <span
                className="font-display text-xs font-medium leading-none truncate max-w-full"
                title={item.label}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
