import { create } from 'zustand';
import type { Language } from '@/lib/i18n';
import { updateProfile } from '@/lib/data/profile';

interface LanguageState {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const PENDING_LANGUAGE_KEY = 'ult_language_pending';

// Always start with 'ru' so SSR and first client render match.
// ThemeProvider / TopNav hydrates the real value from localStorage / profile via useEffect.
export const useLanguageStore = create<LanguageState>((set) => ({
  language: 'ru',
  setLanguage: (lang) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ult_language', lang);
      document.documentElement.lang = lang;
    }
    set({ language: lang });
    // A choice made before signing in is remembered, then saved to the account
    // by ThemeProvider instead of being overwritten by the account's old value.
    updateProfile({ language: lang })
      .then((saved) => {
        if (saved) localStorage.removeItem(PENDING_LANGUAGE_KEY);
        else localStorage.setItem(PENDING_LANGUAGE_KEY, lang);
      })
      .catch(() => {
        // Ignore if offline
      });
  },
}));

// Call this once on the client after mount to sync with localStorage.
export function hydrateLanguage() {
  if (typeof window === 'undefined') return;
  const saved = localStorage.getItem('ult_language') as Language;
  if (saved && ['ru', 'en', 'uz'].includes(saved)) {
    document.documentElement.lang = saved;
    useLanguageStore.setState({ language: saved });
  }
}
