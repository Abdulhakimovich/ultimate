'use client';

import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { UNIFIED_HABIT_COLOR } from '@/lib/constants';
import Modal from '@/components/ui/Modal';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';
import { useLanguageStore } from '@/store/languageStore';
import { t, type Language } from '@/lib/i18n';
import { HABIT_ICONS } from '@/lib/types';
import type { Habit } from '@/lib/types';
import HabitIcon from '@/components/ui/HabitIcon';

interface AddHabitFormData {
  name: string;
  target: number;
}

interface AddHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { name: string; icon: string; color: string; target: number }) => void;
  onDelete?: (habit: Habit) => void;
  editHabit?: Habit | null;
  initialTarget?: number;
  existingHabits?: Habit[];
}

const MAX_HABIT_NAME_LENGTH = 50;

function HabitFormBody({
  editHabit,
  initialTarget,
  language,
  tr,
  onSave,
  onDelete,
  onClose,
}: {
  editHabit?: Habit | null;
  initialTarget: number;
  language: Language;
  tr: ReturnType<typeof t>;
  onSave: (data: { name: string; icon: string; color: string; target: number }) => void;
  onDelete?: (habit: Habit) => void;
  onClose: () => void;
}) {
  const [selectedIcon, setSelectedIcon] = useState<string>(
    editHabit?.icon || HABIT_ICONS[0].key,
  );

  const habitSchema = useMemo(
    () =>
      z.object({
        name: z
          .string()
          .trim()
          .min(
            1,
            language === 'ru'
              ? 'Введите название'
              : language === 'uz'
                ? 'Nomini kiriting'
                : 'Name is required',
          )
          .max(50, tr.profile.nameTooLong),
        target: z.number().min(1, 'Min 1').max(31, 'Max 31'),
      }),
    [language, tr.profile.nameTooLong],
  );

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<AddHabitFormData>({
    resolver: zodResolver(habitSchema),
    defaultValues: {
      name: editHabit?.name || '',
      target: initialTarget,
    },
  });

  const watchedName = useWatch({ control, name: 'name' }) ?? '';

  const onSubmit = (data: AddHabitFormData) => {
    onSave({
      name: data.name,
      icon: selectedIcon,
      color: UNIFIED_HABIT_COLOR,
      target: data.target,
    });
    reset();
    onClose();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <Field
        {...register('name')}
        type="text"
        maxLength={MAX_HABIT_NAME_LENGTH}
        label={tr.habits.name}
        placeholder={tr.habits.namePlaceholder}
        error={errors.name?.message}
        rightSlot={
          <span
            className="font-display text-xs font-semibold tabular-nums text-[var(--muted)]"
            aria-live="polite"
          >
            {watchedName.length}/{MAX_HABIT_NAME_LENGTH}
          </span>
        }
      />

      <Field
        {...register('target', { valueAsNumber: true })}
        type="number"
        min={1}
        max={31}
        label={`${tr.habits.target} (${tr.habits.targetLabel})`}
        error={errors.target?.message}
      />

      <div className="space-y-2">
        <span className="block font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
          {tr.habits.icon}
        </span>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 p-2.5 border border-[var(--line-strong)] bg-[var(--raised)]">
          {HABIT_ICONS.map((icon) => {
            const label = icon.labels?.[language] || icon.label;
            const active =
              selectedIcon === icon.key || selectedIcon === icon.emoji;
            return (
              <button
                key={icon.key}
                type="button"
                onClick={() => setSelectedIcon(icon.key)}
                title={label}
                aria-label={label}
                aria-pressed={active}
                className={[
                  'flex items-center justify-center min-h-[40px] rounded-none border transition-all cursor-pointer',
                  active
                    ? 'border-[var(--electric)] bg-[var(--electric-fill)] text-[var(--on-electric)] shadow-[0_0_10px_var(--glow-soft)]'
                    : 'border-[var(--line)] bg-[var(--panel)] text-[var(--text-2)] hover:border-[var(--line-strong)] hover:text-[var(--text)]',
                ].join(' ')}
              >
                <HabitIcon icon={icon.key} size={17} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-[var(--line)]">
        <div>
          {editHabit && onDelete && (
            <Button
              type="button"
              variant="danger"
              size="sm"
              leftIcon={<Trash2 size={14} />}
              onClick={() => {
                onClose();
                onDelete(editHabit);
              }}
            >
              {tr.tracker.deleteHabit}
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            {tr.ui.cancel}
          </Button>
          <Button type="submit" variant="primary" size="sm">
            {tr.ui.save}
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * Add/Edit habit modal using sharp Field inputs and localized Lucide icon grid.
 * No color picker: completed state is unified electric blue across all habits.
 */
export default function AddHabitModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  editHabit,
  initialTarget = 30,
}: AddHabitModalProps) {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editHabit ? tr.habits.editTitle : tr.habits.addTitle}
      size="md"
    >
      <HabitFormBody
        key={`${editHabit?.id ?? 'new'}-${String(isOpen)}`}
        editHabit={editHabit}
        initialTarget={initialTarget}
        language={language}
        tr={tr}
        onSave={onSave}
        onDelete={onDelete}
        onClose={onClose}
      />
    </Modal>
  );
}
