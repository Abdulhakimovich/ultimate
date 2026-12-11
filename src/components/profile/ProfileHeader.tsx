'use client';

import { useMemo } from 'react';
import { Calendar, Mail, Flame } from 'lucide-react';
import type { Profile } from '@/lib/types';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import { formatDays } from '@/lib/utils/plural';
import HudPanel from '@/components/ui/HudPanel';
import Tag from '@/components/ui/Tag';
import SegmentedBar from '@/components/ui/SegmentedBar';

interface Props {
  profile: Profile;
  email: string | null;
  currentStreak?: number;
}

/**
 * Profile Header card: sharp #0A5CFF avatar square, display name, email,
 * discipline level tag, and 7-segment streak bar.
 */
export default function ProfileHeader({
  profile,
  email,
  currentStreak = 0,
}: Props) {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const initials = useMemo(() => {
    const raw = (profile.display_name || '').trim();
    if (raw) {
      const parts = raw.split(/\s+/).filter(Boolean);
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return raw.slice(0, 2).toUpperCase();
    }
    return (email?.[0] || 'U').toUpperCase();
  }, [profile.display_name, email]);

  const formattedDate = useMemo(() => {
    if (!profile.created_at) return '';
    try {
      const d = new Date(profile.created_at);
      const locales: Record<string, string> = {
        ru: 'ru-RU',
        en: 'en-US',
        uz: 'uz-UZ',
      };
      return d.toLocaleDateString(locales[language] || 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return profile.created_at.slice(0, 10);
    }
  }, [profile.created_at, language]);

  const tier =
    currentStreak < 7
      ? tr.tracker.pathStarter
      : currentStreak < 30
        ? tr.tracker.habitStreaker
        : currentStreak < 100
          ? tr.tracker.consistencyMaster
          : tr.tracker.legendaryDiscipline;

  const filledSegments =
    currentStreak < 7
      ? Math.min(7, currentStreak)
      : currentStreak < 30
        ? Math.max(1, Math.round(((currentStreak - 7) / 23) * 7))
        : currentStreak < 100
          ? Math.max(1, Math.round(((currentStreak - 30) / 70) * 7))
          : 7;

  return (
    <HudPanel chamfer="hero" glow innerClassName="p-6 sm:p-7 space-y-5">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
        {/* Sharp Electric Avatar Square */}
        <div
          className="w-[72px] h-[72px] shrink-0 flex items-center justify-center rounded-none bg-[var(--electric-fill)] border border-[var(--electric)] font-display font-bold text-2xl tracking-[0.06em] text-[var(--on-electric)]"
          style={{ boxShadow: '0 0 18px var(--glow)' }}
        >
          {initials}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap">
            <h1
              className="font-display font-bold text-2xl tracking-[-0.02em] text-[var(--text)] truncate"
              title={profile.display_name || email?.split('@')[0] || tr.profile.title}
            >
              {profile.display_name || email?.split('@')[0] || tr.profile.title}
            </h1>
            <div className="flex justify-center sm:justify-start">
              <Tag variant="electric">{tier}</Tag>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-x-5 gap-y-1 text-xs text-[var(--text-2)]">
            {email && (
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Mail size={13} className="shrink-0 text-[var(--electric-text)]" />
                <span className="truncate" title={email}>{email}</span>
              </span>
            )}
            {formattedDate && (
              <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                <Calendar size={13} className="shrink-0" />
                <span>
                  {tr.profile.memberSince} {formattedDate}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Streak Progress Strip */}
      <div className="pt-4 border-t border-[var(--line)] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-display font-semibold uppercase tracking-[0.1em] text-[var(--text-2)]">
            <Flame size={14} className="text-[var(--electric-text)] animate-flame" />
            <span>{tr.profile.currentStreak}</span>
          </span>
          <span className="font-display font-bold tabular-nums text-[var(--electric-text)]">
            {formatDays(currentStreak, language)}
          </span>
        </div>
        <SegmentedBar filled={filledSegments} segments={7} size="sm" />
      </div>
    </HudPanel>
  );
}
