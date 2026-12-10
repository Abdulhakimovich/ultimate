import { create } from 'zustand';
import { updateProfile } from '@/lib/data/profile';

export type Theme = 'dark' | 'light';
export type ThemeChoice = 'dark' | 'light' | 'system';

interface ThemeState {
  theme: Theme;
  choice: ThemeChoice;
  toggleTheme: () => void;
  setTheme: (t: Theme) => void;
  setThemeChoice: (c: ThemeChoice) => void;
  hydrateTheme: (t: Theme, c?: ThemeChoice) => void;
}

// Always start with 'light' so SSR and first client render match.
// ThemeProvider hydrates the user's saved selection from localStorage via useEffect.
export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: 'light',
  choice: 'light',
  toggleTheme: () => {
    const next: Theme = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },
  setTheme: (t) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ult_theme', t);
      document.documentElement.setAttribute('data-theme', t);
      document.documentElement.style.colorScheme = t;
    }
    set({ theme: t, choice: t });
    updateProfile({ theme: t }).catch(() => {
      // Ignore if offline or not signed in
    });
  },
  setThemeChoice: (c) => {
    const resolved: Theme =
      c === 'system' && typeof window !== 'undefined'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : c === 'light'
          ? 'light'
          : 'dark';
    if (typeof window !== 'undefined') {
      localStorage.setItem('ult_theme', c);
      document.documentElement.setAttribute('data-theme', resolved);
      document.documentElement.style.colorScheme = resolved;
    }
    set({ theme: resolved, choice: c });
    updateProfile({ theme: resolved }).catch(() => {
      // Ignore if offline or not signed in
    });
  },
  hydrateTheme: (t, c) => {
    if (typeof window !== 'undefined') {
      document.documentElement.setAttribute('data-theme', t);
      document.documentElement.style.colorScheme = t;
    }
    set({ theme: t, choice: c ?? t });
  },
}));
