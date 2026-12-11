'use client';

import { CheckCircle2, Award, TrendingUp, Target } from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import { getDaysUnit } from '@/lib/utils/plural';
import type { HabitStats } from '@/lib/stats';
import HudPanel from '@/components/ui/HudPanel';
import IconSquare from '@/components/ui/IconSquare';
import Tag from '@/components/ui/Tag';
import Skeleton from '@/components/ui/Skeleton';

interface Props {
  stats: HabitStats | null;
  loading: boolean;
}

/**
 * Profile Progress card showing 3 clean headline stat figures + active habits tag.
 */
export default function ProgressSection({ stats, loading }: Props) {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  if (loading || !stats) {
    return (
      <HudPanel className="p-5 sm:p-6 space-y-4">
        <Skeleton width="160px" height="20px" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton height={88} />
          <Skeleton height={88} />
          <Skeleton height={88} />
        </div>
      </HudPanel>
    );
  }

  const figures = [
    {
      label: tr.profile.totalCompletions,
      value: stats.totalCompletions,
      unit: '',
      icon: CheckCircle2,
      highlight: true,
    },
    {
      label: tr.profile.bestStreak,
      value: stats.bestStreak,
      unit: getDaysUnit(stats.bestStreak, language, true),
      icon: Award,
      highlight: false,
    },
    {
      label: tr.profile.monthRate,
      value: `${stats.completionRate}%`,
      unit: '',
      icon: TrendingUp,
      highlight: false,
    },
  ];

  return (
    <HudPanel className="p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
          {tr.profile.progressTitle}
        </h2>
        <Tag variant="muted">
          <Target size={12} className="text-[var(--electric-text)]" />
          <span>
            {stats.activeHabits} {tr.profile.activeHabits.toLowerCase()}
          </span>
        </Tag>
      </div>

      {stats.totalCompletions === 0 && stats.activeHabits === 0 ? (
        <div className="p-5 border border-[var(--line)] bg-[var(--raised)] text-center text-sm text-[var(--text-2)]">
          {tr.profile.noDataYet}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {figures.map((fig) => {
            const Icon = fig.icon;
            return (
              <div
                key={fig.label}
                className="p-4 border border-[var(--line)] bg-[var(--raised)] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <span
                    className="block font-display text-xs font-semibold uppercase tracking-[0.1em] text-[var(--muted)] truncate"
                    title={fig.label}
                  >
                    {fig.label}
                  </span>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span
                      className="font-display text-2xl sm:text-[28px] font-bold tabular-nums leading-none"
                      style={{
                        color: fig.highlight
                          ? 'var(--electric-text)'
                          : 'var(--text)',
                      }}
                    >
                      {fig.value}
                    </span>
                    {fig.unit && (
                      <span className="text-xs font-semibold uppercase text-[var(--text-2)]">
                        {fig.unit}
                      </span>
                    )}
                  </div>
                </div>
                <IconSquare size="sm">
                  <Icon size={15} />
                </IconSquare>
              </div>
            );
          })}
        </div>
      )}
    </HudPanel>
  );
}
