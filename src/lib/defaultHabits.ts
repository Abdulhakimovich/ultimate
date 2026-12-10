import type { Habit } from '@/lib/types';

export interface DefaultHabitTemplate {
  key: string;
  icon: string;
  color: string;
  names: Record<'ru' | 'en' | 'uz', string>;
}

/**
 * Starter default habits seeded once for brand-new / empty accounts.
 * Kept concise (5 Atomic Habits staples) with localized titles across ru / en / uz.
 */
export const DEFAULT_HABIT_TEMPLATES: DefaultHabitTemplate[] = [
  {
    key: 'default-water',
    icon: 'water',
    color: '#0A5CFF',
    names: {
      ru: 'Стакан воды утром',
      en: 'Drink Water',
      uz: 'Ertalab suv ichish',
    },
  },
  {
    key: 'default-exercise',
    icon: 'exercise',
    color: '#0A5CFF',
    names: {
      ru: 'Зарядка / спорт',
      en: 'Morning Workout',
      uz: 'Ertalabki mashq',
    },
  },
  {
    key: 'default-reading',
    icon: 'reading',
    color: '#0A5CFF',
    names: {
      ru: 'Чтение (15 мин)',
      en: 'Read for 15 min',
      uz: 'Kitob o‘qish (15 daq)',
    },
  },
  {
    key: 'default-planning',
    icon: 'journal',
    color: '#0A5CFF',
    names: {
      ru: 'Планирование дня',
      en: 'Daily Planning',
      uz: 'Kunni rejalashtirish',
    },
  },
  {
    key: 'default-sleep',
    icon: 'sleep',
    color: '#0A5CFF',
    names: {
      ru: 'Сон до 23:00',
      en: 'Sleep Before 11 PM',
      uz: '23:00 gacha uxlash',
    },
  },
];

const TEMPLATE_BY_NAME = new Map<string, Record<'ru' | 'en' | 'uz', string>>();
for (const tpl of DEFAULT_HABIT_TEMPLATES) {
  TEMPLATE_BY_NAME.set(tpl.names.ru, tpl.names);
  TEMPLATE_BY_NAME.set(tpl.names.en, tpl.names);
  TEMPLATE_BY_NAME.set(tpl.names.uz, tpl.names);
}

/**
 * Resolves a localized display name if the habit still matches one of the starter templates.
 */
export function resolveStarterHabitName(
  habit: Habit,
  lang: 'ru' | 'en' | 'uz',
): string | null {
  const matched = TEMPLATE_BY_NAME.get(habit.name);
  return matched ? matched[lang] : null;
}
