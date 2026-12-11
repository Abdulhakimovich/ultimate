'use client';

import { useMemo } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { useHabitsStore } from '@/store/habitsStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import { toDateString } from '@/lib/utils/dates';
import { isHabitCompletedOnDate } from '@/lib/utils/calculations';
import HudPanel from '@/components/ui/HudPanel';
import IconSquare from '@/components/ui/IconSquare';

/**
 * 53-week yearly consistency heatmap with 5 sharp electric-blue steps and Less/More legend.
 */
export default function HeatmapCalendar() {
  const habits = useHabitsStore((s) => s.habits);
  const completions = useHabitsStore((s) => s.completions);
  const allCompletions = useHabitsStore((s) => s.allCompletions);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const completionData = allCompletions.length > 0 ? allCompletions : completions;

  const { weeks, monthLabels } = useMemo(() => {
    const today = new Date();
    const dayOfWeek = (today.getDay() + 6) % 7; // Mon=0..Sun=6
    const totalWeeks = 53;
    const totalDays = totalWeeks * 7;
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (totalDays - 1 - (6 - dayOfWeek)));

    const days: { date: Date; dateStr: string; count: number; pct: number }[] = [];
    const curr = new Date(startDate);

    for (let i = 0; i < totalDays; i++) {
      const dStr = toDateString(curr);
      const count = habits.filter((h) =>
        isHabitCompletedOnDate(completionData, h.id, dStr),
      ).length;
      const pct = habits.length > 0 ? count / habits.length : 0;
      days.push({
        date: new Date(curr),
        dateStr: dStr,
        count,
        pct,
      });
      curr.setDate(curr.getDate() + 1);
    }

    const weekCols: (typeof days)[] = [];
    for (let w = 0; w < totalWeeks; w++) {
      weekCols.push(days.slice(w * 7, (w + 1) * 7));
    }

    const mLabels: { text: string; colIndex: number }[] = [];
    let lastMonth = -1;
    weekCols.forEach((col, idx) => {
      const m = col[0].date.getMonth();
      if (m !== lastMonth) {
        mLabels.push({ text: tr.shortMonths[m], colIndex: idx });
        lastMonth = m;
      }
    });

    return { weeks: weekCols, monthLabels: mLabels };
  }, [habits, completionData, tr.shortMonths]);

  const weekdayShorts = [
    tr.tracker.weekdays[0],
    '',
    tr.tracker.weekdays[2],
    '',
    tr.tracker.weekdays[4],
    '',
    '',
  ];

  const legendColors = [
    { bg: 'var(--off)', border: 'var(--line)', label: '0%' },
    { bg: 'var(--heatmap-1)', border: 'var(--line-strong)', label: '1-25%' },
    { bg: 'var(--heatmap-2)', border: 'var(--line-strong)', label: '26-50%' },
    { bg: 'var(--heatmap-3)', border: 'var(--electric)', label: '51-75%' },
    { bg: 'var(--heatmap-4)', border: 'var(--electric)', label: '76-100%' },
  ];

  const activeDaysCount = useMemo(
    () =>
      weeks.reduce(
        (sum, col) => sum + col.filter((day) => day.count > 0).length,
        0,
      ),
    [weeks],
  );
  const totalHeatmapMarks = useMemo(
    () =>
      weeks.reduce(
        (sum, col) =>
          sum + col.reduce((inner, day) => inner + day.count, 0),
        0,
      ),
    [weeks],
  );

  return (
    <HudPanel className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <IconSquare size="sm">
            <CalendarIcon size={15} />
          </IconSquare>
          <div>
            <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
              {tr.analytics.heatmapTitle}
            </h2>
            <p className="text-xs text-[var(--text-2)]">
              {tr.analytics.heatmapSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 font-display text-xs text-[var(--muted)] self-end sm:self-center">
          <span>{tr.analytics.less}</span>
          {legendColors.map((step, i) => (
            <span
              key={step.label}
              title={step.label}
              className="inline-block w-3.5 h-3.5 rounded-none"
              style={{
                background: step.bg,
                border: `1px solid ${step.border}`,
                boxShadow: i === 4 ? '0 0 8px var(--glow-soft)' : 'none',
              }}
            />
          ))}
          <span>{tr.analytics.more}</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[680px] w-full">
          {/* Month labels */}
          <div className="flex font-display text-xs mb-1.5 pl-7 text-[var(--muted)] w-full">
            {weeks.map((_, idx) => {
              const match = monthLabels.find((m) => m.colIndex === idx);
              return (
                <div
                  key={idx}
                  className="flex-1 min-w-0 text-left overflow-visible whitespace-nowrap"
                >
                  {match ? match.text : ''}
                </div>
              );
            })}
          </div>

          {/* 7x53 Grid */}
          <div className="flex w-full items-stretch">
            <div className="flex flex-col justify-between pr-2 font-display text-xs select-none text-[var(--muted)] w-7 shrink-0 py-0.5">
              {weekdayShorts.map((lbl, idx) => (
                <div key={idx} className="text-right leading-none h-3 flex items-center justify-end">
                  {lbl}
                </div>
              ))}
            </div>

            <div
              className="flex gap-[3px] flex-1 w-full justify-between"
              role="img"
              aria-label={`${tr.analytics.heatmapTitle}: ${activeDaysCount} ${tr.analytics.activeDaysLabel}, ${totalHeatmapMarks} ${tr.analytics.checkinsLabel}`}
            >
              {weeks.map((col, colIdx) => (
                <div
                  key={colIdx}
                  className="flex flex-col gap-[3px] flex-1 min-w-[7px]"
                >
                  {col.map((day) => {
                    let bg = 'var(--off)';
                    let border = 'var(--line)';
                    let glow = 'none';

                    if (day.pct > 0 && day.pct <= 0.25) {
                      bg = 'var(--heatmap-1)';
                      border = 'var(--line-strong)';
                    } else if (day.pct > 0.25 && day.pct <= 0.5) {
                      bg = 'var(--heatmap-2)';
                      border = 'var(--line-strong)';
                    } else if (day.pct > 0.5 && day.pct <= 0.75) {
                      bg = 'var(--heatmap-3)';
                      border = 'var(--electric)';
                    } else if (day.pct > 0.75) {
                      bg = 'var(--heatmap-4)';
                      border = 'var(--electric)';
                      glow = '0 0 6px var(--glow)';
                    }

                    return (
                      <div
                        key={day.dateStr}
                        className="w-full aspect-square rounded-none transition-transform hover:scale-125"
                        style={{
                          background: bg,
                          border: `1px solid ${border}`,
                          boxShadow: glow,
                        }}
                        title={`${day.dateStr}: ${day.count}/${habits.length} (${Math.round(day.pct * 100)}%)`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only">
        {`${tr.analytics.heatmapTitle}: ${activeDaysCount} ${tr.analytics.activeDaysLabel}, ${totalHeatmapMarks} ${tr.analytics.checkinsLabel}.`}
      </p>
    </HudPanel>
  );
}
