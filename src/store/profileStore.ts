'use client';
import { create } from 'zustand';
import type { Profile } from '@/lib/types';
import { getProfile, updateProfile } from '@/lib/data/profile';
import { useToastStore } from '@/stores/toastStore';
import { useLanguageStore } from '@/store/languageStore';
import { DATA_ERRORS } from '@/lib/errors';

interface ProfileState {
  profile: Profile | null;
  loading: boolean;
  setProfile: (p: Profile | null) => void;
  loadProfile: () => Promise<void>;
  saveProfile: (partial: Partial<Profile>) => Promise<void>;
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  profile: null,
  loading: true,
  setProfile: (p) => set({ profile: p, loading: false }),
  loadProfile: async () => {
    try {
      // A refresh of an already shown profile must not flash the skeleton
      set({ loading: !get().profile });
      const p = await getProfile();
      set({ profile: p, loading: false });
    } catch (err) {
      console.error('Failed to load profile:', err);
      set({ loading: false });
    }
  },
  saveProfile: async (partial) => {
    const previous = get().profile;
    // optimistic update
    set({ profile: previous ? { ...previous, ...partial } : null });
    try {
      await updateProfile(partial);
    } catch (err) {
      // rollback
      set({ profile: previous });
      useToastStore.getState().addToast({
        message: DATA_ERRORS.save[useLanguageStore.getState().language],
        variant: 'error',
      });
      throw err;
    }
  },
}));
