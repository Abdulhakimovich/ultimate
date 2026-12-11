'use client';

import { useMemo, useState, useId } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Habit, HabitCompletion } from '@/lib/types';
import { toDateString } from '@/lib/utils/dates';
import { countCompletionsInRange } from '@/lib/utils/calculations';
import type { t } from '@/lib/i18n';
import Segmented from '@/components/ui/Segmented';

export interface DailyStatPoint {
  day: number;
  dateStr: string;
  pct: number;
  done: number;
  isToday: boolean;
  isFuture: boolean;
}

interface ExecutionTrendPanelProps {
  habits: Habit[];
  allCompletions: HabitCompletion[];
  currentMonth: Date;
  dayStats: DailyStatPoint[];
  overallPct: number;
  onSelectMonth: (date: Date) => void;
  tr: ReturnType<typeof t>;
}

const SVG_W = 1000;
const SVG_H = 220;
const PAD_Y = 20;

/**
 * Execution trend chart embedded inside the Habits panel:
 * switches between DAILY · SELECTED MONTH and MONTHLY · FULL YEAR,
 * plots nothing for pre-start or future periods, and provides clickable YEAR + JAN..DEC chips.
 */
export default function ExecutionTrendPanel({
  habits,
  allCompletions,
  currentMonth,
  dayStats,
  overallPct,
  onSelectMonth,
  tr,
}: ExecutionTrendPanelProps) {
  const [mode, setMode] = useState<'monthly' | 'daily'>('daily');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const gradId = useId();

  const selectedYear = currentMonth.getFullYear();
  const selectedMonthIdx = currentMonth.getMonth();
  const now = useMemo(() => new Date(), []);

  // Determine earliest check-in month across history to avoid flat 0% tails before start
  const earliestMonthKey = useMemo(() => {
    if (allCompletions.length === 0) return null;
    let minDate = allCompletions[0].completed_date;
    for (const c of allCompletions) {
      if (c.completed_date < minDate) minDate = c.completed_date;
    }
    return minDate.slice(0, 7); // YYYY-MM
  }, [allCompletions]);

  // Build 12 monthly completion rates for selectedYear
  const monthlyPoints = useMemo(() => {
    return Array.from({ length: 12 }, (_, mIdx) => {
      const mStart = new Date(selectedYear, mIdx, 1);
      const mEnd = new Date(selectedYear, mIdx + 1, 0);
      const daysInM = mEnd.getDate();
      const monthKey = `${selectedYear}-${String(mIdx + 1).padStart(2, '0')}`;

      const isFutureMonth =
        selectedYear > now.getFullYear() ||
        (selectedYear === now.getFullYear() && mIdx > now.getMonth());
      const isBeforeFirst =
        earliestMonthKey !== null && monthKey < earliestMonthKey;

      if (habits.length === 0 || isFutureMonth || isBeforeFirst || !earliestMonthKey) {
        return {
          label: tr.shortMonths[mIdx].toUpperCase(),
          pct: null as number | null,
          isCurrent:
            selectedYear === now.getFullYear() && mIdx === now.getMonth(),
          isSelected: mIdx === selectedMonthIdx,
        };
      }

      const startStr = toDateString(mStart);
      const elapsedDays =
        selectedYear === now.getFullYear() && mIdx === now.getMonth()
          ? Math.max(1, now.getDate())
          : daysInM;
      const elapsedEndStr = toDateString(new Date(selectedYear, mIdx, elapsedDays));

      let totalDone = 0;
      for (const h of habits) {
        totalDone += countCompletionsInRange(
          allCompletions,
          h.id,
          startStr,
          elapsedEndStr,
        );
      }

      const maxPossible = habits.length * elapsedDays;
      const pct = maxPossible > 0 ? Math.min(100, Math.round((totalDone / maxPossible) * 100)) : 0;

      return {
        label: tr.shortMonths[mIdx].toUpperCase(),
        pct,
        isCurrent:
          selectedYear === now.getFullYear() && mIdx === now.getMonth(),
        isSelected: mIdx === selectedMonthIdx,
      };
    });
  }, [
    selectedYear,
    selectedMonthIdx,
    now,
    earliestMonthKey,
    habits,
    allCompletions,
    tr.shortMonths,
  ]);

  // Unified chart series depending on selected mode
  const series = useMemo(() => {
    if (mode === 'daily') {
      return dayStats.map((d) => ({
        xLabel: String(d.day),
        pct: d.isFuture ? null : d.pct,
        isHighlight: d.isToday,
        tagPrefix: d.isToday
          ? tr.tracker.todayDate.toUpperCase()
          : `${tr.shortMonths[selectedMonthIdx].toUpperCase()} ${d.day}`,
      }));
    }

    return monthlyPoints.map((m) => ({
      xLabel: m.label,
      pct: m.pct,
      isHighlight: m.isSelected,
      tagPrefix: `${m.label} ${selectedYear}`,
    }));
  }, [mode, dayStats, monthlyPoints, tr.tracker.todayDate, tr.shortMonths, selectedMonthIdx, selectedYear]);

  const plottedPts = useMemo(() => {
    const count = Math.max(1, series.length);
    const colX = (i: number) => ((i + 0.5) / count) * SVG_W;
    const valY = (v: number) => SVG_H - PAD_Y - (v / 100) * (SVG_H - PAD_Y * 2);

    const pts: Array<{
      idx: number;
      x: number;
      y: number;
      pct: number;
      isHighlight: boolean;
      tagPrefix: string;
    }> = [];

    series.forEach((item, idx) => {
      if (item.pct !== null) {
        pts.push({
          idx,
          x: colX(idx),
          y: valY(item.pct),
          pct: item.pct,
          isHighlight: item.isHighlight,
          tagPrefix: item.tagPrefix,
        });
      }
    });

    const lineD =
      pts.length > 0
        ? `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L')}`
        : '';
    const areaD =
      pts.length > 1
        ? `${lineD} L${pts[pts.length - 1].x.toFixed(1)} ${SVG_H} L${pts[0].x.toFixed(1)} ${SVG_H} Z`
        : '';

    const activePt =
      (hoveredIdx !== null ? pts.find((p) => p.idx === hoveredIdx) : null) ??
      pts.find((p) => p.isHighlight) ??
      pts[pts.length - 1] ??
      null;

    return { pts, lineD, areaD, activePt, valY };
  }, [series, hoveredIdx]);

  const yTicks = [100, 75, 50, 25, 0];

  if (habits.length === 0) return null;

  return (
    <div className="border-t border-[var(--line)] bg-[var(--panel)] p-5 sm:p-7 space-y-6">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h3 className="font-display text-lg sm:text-xl font-semibold tracking-[-0.01em] text-[var(--text)]">
          {tr.tracker.executionTrend}
        </h3>

        <Segmented
          size="sm"
          value={mode}
          onChange={setMode}
          ariaLabel={tr.tracker.executionTrend}
          options={[
            { value: 'monthly', label: tr.tracker.fullYear },
            { value: 'daily', label: tr.tracker.selectedMonth },
          ]}
        />
      </div>

      {/* SVG Plot + Y Axis */}
      <div className="overflow-x-auto">
        <div className={mode === 'daily' ? 'min-w-[680px]' : 'min-w-[520px]'}>
          <div className="grid grid-cols-[44px_minmax(0,1fr)] items-stretch gap-3">
            {/* Y-Axis percentage ticks */}
            <div className="relative h-[220px] select-none">
              {yTicks.map((tick) => {
                const topPx = plottedPts.valY(tick);
                return (
                  <span
                    key={tick}
                    className="absolute right-0 -translate-y-1/2 font-display text-xs font-semibold tabular-nums text-[var(--muted)]"
                    style={{ top: `${topPx}px` }}
                  >
                    {tick}%
                  </span>
                );
              })}
            </div>

            {/* Chart Area */}
            <div className="relative h-[220px]">
              <svg
                width="100%"
                height={SVG_H}
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                preserveAspectRatio="none"
                role="img"
                aria-label={tr.tracker.executionTrend}
                className="block overflow-visible"
                style={{ filter: 'drop-shadow(0 0 8px var(--glow-soft))' }}
              >
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--electric)" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="var(--electric)" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Horizontal dashed grid lines */}
                {yTicks.map((tick) => {
                  const y = plottedPts.valY(tick);
                  return (
                    <line
                      key={tick}
                      x1={0}
                      y1={y}
                      x2={SVG_W}
                      y2={y}
                      stroke="var(--line-strong)"
                      strokeWidth={1}
                      strokeDasharray="3 5"
                      opacity={0.65}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                })}

                {/* Highlight vertical dashed guide line */}
                {plottedPts.activePt && (
                  <line
                    x1={plottedPts.activePt.x}
                    y1={0}
                    x2={plottedPts.activePt.x}
                    y2={SVG_H}
                    stroke="var(--electric-text)"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                    opacity={0.7}
                    vectorEffect="non-scaling-stroke"
                  />
                )}

                {/* Area gradient */}
                {plottedPts.areaD && (
                  <path d={plottedPts.areaD} fill={`url(#${gradId})`} stroke="none" />
                )}

                {/* Main electric polyline */}
                {plottedPts.lineD && (
                  <path
                    d={plottedPts.lineD}
                    fill="none"
                    stroke="var(--electric)"
                    strokeWidth={2.5}
                    strokeLinejoin="miter"
                    strokeLinecap="square"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </svg>

              {/* Interactive Square Vertices */}
              {plottedPts.pts.map((pt) => {
                const isFocus = plottedPts.activePt?.idx === pt.idx;
                const sizePx = isFocus ? 12 : 7;
                return (
                  <button
                    key={pt.idx}
                    type="button"
                    onMouseEnter={() => setHoveredIdx(pt.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onFocus={() => setHoveredIdx(pt.idx)}
                    onBlur={() => setHoveredIdx(null)}
                    aria-label={`${pt.tagPrefix}: ${pt.pct}%`}
                    className="absolute rounded-none cursor-pointer transition-transform before:content-[''] before:absolute before:-inset-3"
                    style={{
                      left: `${(pt.x / SVG_W) * 100}%`,
                      top: `${pt.y}px`,
                      width: `${sizePx}px`,
                      height: `${sizePx}px`,
                      marginLeft: `${-sizePx / 2}px`,
                      marginTop: `${-sizePx / 2}px`,
                      background: isFocus ? 'var(--core)' : 'var(--electric-fill)',
                      outline: isFocus ? '2px solid var(--electric-text)' : 'none',
                      outlineOffset: isFocus ? '2px' : '0px',
                      boxShadow: isFocus ? '0 0 14px var(--glow)' : 'none',
                    }}
                  />
                );
              })}

              {/* Highlight Tag */}
              {plottedPts.activePt && (
                <div
                  className="pointer-events-none absolute -translate-x-1/2 px-2.5 py-1 bg-[var(--electric-fill)] text-[var(--on-electric)] font-display text-xs font-semibold tracking-[0.08em] uppercase whitespace-nowrap z-20"
                  style={{
                    left: `${Math.max(8, Math.min(92, (plottedPts.activePt.x / SVG_W) * 100))}%`,
                    top: `${
                      plottedPts.activePt.y < 54
                        ? plottedPts.activePt.y + 16
                        : plottedPts.activePt.y - 38
                    }px`,
                    boxShadow: '0 0 14px var(--glow)',
                  }}
                >
                  {plottedPts.activePt.tagPrefix} · {plottedPts.activePt.pct}%
                </div>
              )}
            </div>
          </div>

          <p className="sr-only">
            {tr.tracker.executionTrend}: {tr.shortMonths[selectedMonthIdx]} {selectedYear},{' '}
            {overallPct.toFixed(0)}%.
          </p>

          {/* X-Axis Labels aligned to columns */}
          <div className="mt-2.5 grid grid-cols-[44px_minmax(0,1fr)] gap-3">
            <div />
            <div
              className="grid items-center"
              style={{
                gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`,
              }}
            >
              {series.map((item, idx) => (
                <span
                  key={idx}
                  className="text-center font-display text-xs tabular-nums"
                  style={{
                    fontWeight: item.isHighlight ? 700 : 500,
                    color: item.isHighlight
                      ? 'var(--electric-text)'
                      : 'var(--muted)',
                  }}
                >
                  {item.xLabel}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Year & 12 Month Chips Footer */}
      <div className="flex items-center gap-2 flex-wrap pt-5 border-t border-[var(--line)]">
        <div className="inline-flex items-stretch border border-[var(--line-strong)] bg-[var(--raised)] mr-2">
          <button
            type="button"
            onClick={() => onSelectMonth(new Date(selectedYear - 1, selectedMonthIdx, 1))}
            className="flex min-w-[36px] min-h-[36px] items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--glow-soft)] cursor-pointer transition-colors"
            aria-label={tr.ui.prev}
          >
            <ChevronLeft size={15} />
          </button>
          <span className="inline-flex items-center gap-2 px-3 font-display text-xs font-bold uppercase tracking-[0.1em] text-[var(--text)]">
            <Calendar size={14} className="text-[var(--electric-text)]" />
            <span>
              {tr.yearLabel.toUpperCase()} {selectedYear}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onSelectMonth(new Date(selectedYear + 1, selectedMonthIdx, 1))}
            className="flex min-w-[36px] min-h-[36px] items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--glow-soft)] cursor-pointer transition-colors"
            aria-label={tr.ui.next}
          >
            <ChevronRight size={15} />
          </button>
        </div>

        {monthlyPoints.map((m, mIdx) => {
          const isSelected = mIdx === selectedMonthIdx;
          return (
            <button
              key={m.label}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectMonth(new Date(selectedYear, mIdx, 1))}
              className={[
                'inline-flex items-center gap-1.5 min-h-[36px] px-3 font-display text-xs font-semibold uppercase tracking-[0.08em] rounded-none transition-all cursor-pointer',
                isSelected
                  ? 'bg-[var(--electric-fill)] text-[var(--on-electric)] shadow-[0_0_12px_var(--glow-soft)]'
                  : 'border border-[var(--line)] bg-transparent text-[var(--text-2)] hover:border-[var(--line-strong)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              <span>{m.label}</span>
              {isSelected && (
                <span className="px-1.5 py-0.5 bg-white/20 text-[var(--on-electric)] tabular-nums leading-none">
                  {overallPct.toFixed(0)}%
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
