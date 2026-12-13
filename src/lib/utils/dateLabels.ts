import { t, type Language } from '@/lib/i18n';

// Built from the app's own translations: browser Intl support for Uzbek is uneven,
// and Russian dates need the genitive month form ("5 декабря").
const RU_MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

/** "December 5" / "5 декабря" / "5-dekabr" */
export function formatDayMonth(date: Date, language: Language): string {
  const day = date.getDate();
  const month = date.getMonth();
  if (language === 'ru') return `${day} ${RU_MONTHS_GENITIVE[month]}`;
  const name = t(language).months[month];
  return language === 'uz' ? `${day}-${name.toLowerCase()}` : `${name} ${day}`;
}

/** formatDayMonth plus the year. */
export function formatLongDate(date: Date, language: Language): string {
  const separator = language === 'ru' ? ' ' : ', ';
  return `${formatDayMonth(date, language)}${separator}${date.getFullYear()}`;
}

/** Upper-case eyebrow such as "SATURDAY · 12 DEC 2026" or "SAT · 12 DEC". */
export function formatEyebrowDate(date: Date, language: Language, compact = false): string {
  const tr = t(language);
  const weekdayIndex = (date.getDay() + 6) % 7;
  const weekday = (compact ? tr.tracker.weekdays : tr.tracker.weekdaysFull)[weekdayIndex];
  const month = tr.shortMonths[date.getMonth()];
  const year = compact ? '' : ` ${date.getFullYear()}`;
  return `${weekday} · ${date.getDate()} ${month}${year}`.toUpperCase();
}
