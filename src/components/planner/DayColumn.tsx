'use client';

import { useState, useCallback, useRef } from 'react';
import { Plus, ChevronDown, BookOpen } from 'lucide-react';
import { usePlannerStore } from '@/store/plannerStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import type { Task } from '@/lib/types';
import { isToday, formatDotDate, toDateString } from '@/lib/utils/dates';
import { calculateTaskStats } from '@/lib/utils/calculations';
import { triggerFeedback } from '@/lib/feedback';
import HudPanel from '@/components/ui/HudPanel';
import Ring from '@/components/ui/Ring';
import Tag from '@/components/ui/Tag';
import TaskRow from './TaskRow';
import DailyNotes from './DailyNotes';

const NO_TASKS: Task[] = [];

interface DayColumnProps {
  date: Date;
  /** Mon=0 ... Sun=6 */
  dayIndex: number;
}

/**
 * Day card in the Weekly Planner:
 * HUD panel (electric outline when today), 56px segmented progress Ring,
 * task list with one quiet empty line and one compact + Add task button,
 * plus collapsible Daily reflection (open by default for today only).
 */
export default function DayColumn({ date, dayIndex }: DayColumnProps) {
  const dateStr = toDateString(date);
  const tasks = usePlannerStore((s) => s.tasksByDate[dateStr] ?? NO_TASKS);
  const entry = usePlannerStore((s) => s.entriesByDate[dateStr]);
  const addTask = usePlannerStore((s) => s.addTask);
  const toggleTask = usePlannerStore((s) => s.toggleTask);
  const updateTask = usePlannerStore((s) => s.updateTask);
  const deleteTask = usePlannerStore((s) => s.deleteTask);

  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const today = isToday(date);
  const isWeekend = dayIndex >= 5;
  const [newTaskText, setNewTaskText] = useState('');
  const [showNewTask, setShowNewTask] = useState(false);
  const [reflectionOpen, setReflectionOpen] = useState(today);
  const inputRef = useRef<HTMLInputElement>(null);

  const stats = calculateTaskStats(tasks);

  const handleAddTask = useCallback(() => {
    const text = newTaskText.trim();
    if (text) {
      addTask(dateStr, text);
      setNewTaskText('');
    }
    setShowNewTask(false);
  }, [newTaskText, addTask, dateStr]);

  const handleNewTaskKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleAddTask();
      } else if (e.key === 'Escape') {
        setNewTaskText('');
        setShowNewTask(false);
      }
    },
    [handleAddTask],
  );

  return (
    <HudPanel
      accentBorder={today}
      cornerTick
      className="flex flex-col h-full overflow-hidden"
    >
      {/* Column Header */}
      <div
        className="px-3.5 py-3 border-b"
        style={{
          background: today
            ? 'var(--glow-soft)'
            : isWeekend
              ? 'var(--raised)'
              : 'var(--panel)',
          borderTop: today ? '2px solid var(--electric)' : undefined,
          borderColor: today ? 'var(--electric)' : 'var(--line)',
          boxShadow: today ? '0 2px 12px var(--glow-soft)' : undefined,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div
              className="font-display text-sm font-bold uppercase tracking-[0.08em]"
              style={{
                color: today
                  ? 'var(--electric-text)'
                  : isWeekend
                    ? 'var(--weekend)'
                    : 'var(--text)',
              }}
            >
              {tr.tracker.weekdays[dayIndex]}
            </div>
            <div className="font-display text-xs tabular-nums text-[var(--text-2)] mt-0.5">
              {formatDotDate(date)}
            </div>
          </div>

          {today && <Tag variant="solid">{tr.ui.today}</Tag>}
        </div>
      </div>

      {/* 56px Daily Progress Ring */}
      <div className="flex items-center justify-center gap-3 px-3 py-3 border-b border-[var(--line)] bg-[var(--panel)]">
        <Ring percentage={stats.percentage} size={56} strokeWidth={5} />
        <div className="min-w-0">
          <div className="font-display text-sm font-bold tabular-nums text-[var(--text)]">
            {stats.completed}/{stats.total}
          </div>
          <div className="font-display text-xs uppercase tracking-[0.08em] text-[var(--muted)]">
            {tr.planner.completed}
          </div>
        </div>
      </div>

      {/* Tasks Section */}
      <div className="p-3 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5 flex-1">
          {tasks.length === 0 && !showNewTask && (
            <p className="py-3 text-center text-xs text-[var(--muted)]">
              {tr.planner.noTasks}
            </p>
          )}

          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              id={task.id}
              text={task.text}
              completed={task.completed}
              onToggle={() => {
                triggerFeedback(!task.completed ? 'check' : 'uncheck');
                toggleTask(task.id, dateStr);
              }}
              onUpdate={(text) => updateTask(task.id, { text })}
              onDelete={() => deleteTask(task.id, dateStr)}
            />
          ))}

          {showNewTask && (
            <div className="flex items-center gap-2 px-2.5 py-2 bg-[var(--raised)] border border-[var(--electric)]">
              <Plus size={14} className="text-[var(--electric-text)] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                onBlur={handleAddTask}
                onKeyDown={handleNewTaskKeyDown}
                placeholder={tr.planner.newTaskPlaceholder}
                className="flex-1 min-w-0 text-xs bg-transparent text-[var(--text)] placeholder:text-[var(--muted)] outline-none"
                aria-label={tr.planner.addTask}
                autoFocus
              />
            </div>
          )}

          {!showNewTask && (
            <button
              type="button"
              onClick={() => {
                setShowNewTask(true);
                setTimeout(() => inputRef.current?.focus(), 40);
              }}
              className="w-full min-h-[40px] flex items-center justify-center gap-1.5 border border-dashed border-[var(--line-strong)] bg-transparent text-xs font-display font-semibold uppercase tracking-[0.06em] text-[var(--text-2)] hover:border-[var(--electric)] hover:bg-[var(--glow-soft)] hover:text-[var(--text)] transition-colors cursor-pointer no-print"
            >
              <Plus size={13} />
              <span>{tr.planner.addTask}</span>
            </button>
          )}
        </div>

        {/* Footer Tally */}
        <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--line)] text-[var(--text-2)] tabular-nums">
          <span>✓ {stats.completed}</span>
          <span>
            {tr.planner.remaining}: {stats.total - stats.completed}
          </span>
        </div>
      </div>

      {/* Collapsible Daily Reflection (open by default ONLY on today) */}
      <div className="px-3 pb-3 pt-2 border-t border-[var(--line)] bg-[var(--panel)]">
        <button
          type="button"
          onClick={() => setReflectionOpen((v) => !v)}
          aria-expanded={reflectionOpen}
          className="w-full min-h-[38px] flex items-center justify-between px-2 py-1.5 font-display text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-2)] hover:bg-[var(--raised)] hover:text-[var(--text)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <BookOpen size={13} className="text-[var(--electric-text)]" />
            <span>{tr.planner.dailyReflection}</span>
          </span>
          <ChevronDown
            size={14}
            className={`transition-transform duration-150 ${
              reflectionOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {reflectionOpen && (
          <div className="space-y-2.5 mt-2.5 pt-2.5 border-t border-[var(--line)]">
            <DailyNotes
              key={`${dateStr}-notes`}
              title={tr.planner.notes}
              dateStr={dateStr}
              field="notes"
              values={entry?.notes || ['', '', '', '']}
            />
            <DailyNotes
              key={`${dateStr}-improvements`}
              title={tr.planner.improvements}
              dateStr={dateStr}
              field="improvements"
              values={entry?.improvements || ['', '', '', '']}
            />
            <DailyNotes
              key={`${dateStr}-gratitude`}
              title={tr.planner.gratitude}
              dateStr={dateStr}
              field="gratitude"
              values={entry?.gratitude || ['', '', '', '']}
            />
          </div>
        )}
      </div>
    </HudPanel>
  );
}
