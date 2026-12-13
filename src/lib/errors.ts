import type { Language } from '@/lib/i18n';

type Localized = Record<Language, string>;

export const DATA_ERRORS = {
  load: {
    en: 'Could not load your data. Check your connection and try again.',
    ru: 'Не удалось загрузить данные. Проверьте подключение и повторите попытку.',
    uz: 'Ma’lumotlarni yuklab bo‘lmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.',
  },
  save: {
    en: 'Your change was not saved. Check your connection and try again.',
    ru: 'Изменение не сохранено. Проверьте подключение и повторите попытку.',
    uz: 'O‘zgarish saqlanmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.',
  },
} satisfies Record<string, Localized>;

const AUTH_ERRORS: Record<string, Localized> = {
  invalid_credentials: {
    en: 'Incorrect email or password.',
    ru: 'Неверный email или пароль.',
    uz: 'Email yoki parol noto‘g‘ri.',
  },
  email_not_confirmed: {
    en: 'Confirm your email first. Check your inbox for the link.',
    ru: 'Сначала подтвердите email: ссылка отправлена вам на почту.',
    uz: 'Avval emailingizni tasdiqlang: havola pochtangizga yuborilgan.',
  },
  user_already_exists: {
    en: 'An account with this email already exists.',
    ru: 'Аккаунт с таким email уже существует.',
    uz: 'Bu email bilan hisob allaqachon mavjud.',
  },
  weak_password: {
    en: 'This password is too weak. Choose a stronger one.',
    ru: 'Слишком простой пароль. Придумайте более надёжный.',
    uz: 'Parol juda oddiy. Kuchliroq parol tanlang.',
  },
  same_password: {
    en: 'The new password must differ from the current one.',
    ru: 'Новый пароль должен отличаться от текущего.',
    uz: 'Yangi parol joriy paroldan farq qilishi kerak.',
  },
  over_request_rate_limit: {
    en: 'Too many attempts. Wait a few minutes and try again.',
    ru: 'Слишком много попыток. Подождите несколько минут.',
    uz: 'Urinishlar juda ko‘p. Bir necha daqiqa kuting.',
  },
  over_email_send_rate_limit: {
    en: 'Too many emails requested. Wait a few minutes and try again.',
    ru: 'Слишком много писем. Подождите несколько минут.',
    uz: 'Juda ko‘p xat so‘raldi. Bir necha daqiqa kuting.',
  },
};

const AUTH_FALLBACK: Localized = {
  en: 'Something went wrong. Please try again.',
  ru: 'Что-то пошло не так. Повторите попытку.',
  uz: 'Xatolik yuz berdi. Qayta urinib ko‘ring.',
};

/** Translates a Supabase Auth error into the interface language. */
export function authErrorMessage(error: unknown, language: Language): string {
  const code = (error as { code?: unknown } | null)?.code;
  const known = typeof code === 'string' ? AUTH_ERRORS[code] : undefined;
  if (!known) console.error('Auth error:', error);
  return (known ?? AUTH_FALLBACK)[language];
}

/** Raw text of an Error or of a Supabase error object (which is a plain object). */
export function errorText(error: unknown): string {
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === 'string' ? message : '';
}
