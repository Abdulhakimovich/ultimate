'use client';

import { useState } from 'react';
import { User, Check, Loader2 } from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { useProfileStore } from '@/store/profileStore';
import { useToastStore } from '@/stores/toastStore';
import { t } from '@/lib/i18n';
import HudPanel from '@/components/ui/HudPanel';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';

/**
 * Editable personal display name section using sharp Field and primary Button.
 */
export default function PersonalInfoSection() {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  const profile = useProfileStore((s) => s.profile);
  const saveProfile = useProfileStore((s) => s.saveProfile);
  const addToast = useToastStore((s) => s.addToast);

  const [name, setName] = useState(profile?.display_name || '');
  const [prevProfileName, setPrevProfileName] = useState(profile?.display_name || '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (profile?.display_name && profile.display_name !== prevProfileName) {
    setPrevProfileName(profile.display_name);
    setName(profile.display_name);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();

    if (trimmed.length < 1) {
      setError(tr.profile.nameRequired);
      return;
    }
    if (trimmed.length > 50) {
      setError(tr.profile.nameTooLong);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await saveProfile({ display_name: trimmed });
      addToast({ message: tr.profile.nameSaved, variant: 'success' });
    } catch {
      // Error toast and rollback handled by profileStore
    } finally {
      setSaving(false);
    }
  };

  const isChanged = (profile?.display_name || '') !== name.trim();

  return (
    <HudPanel className="p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <User size={16} className="text-[var(--electric-text)]" />
        <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
          {tr.profile.personalInfo}
        </h2>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <Field
          id="displayName"
          type="text"
          containerClassName="flex-1"
          label={tr.profile.editName}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          placeholder={tr.profile.namePlaceholder}
          maxLength={60}
          error={error ?? undefined}
        />

        <Button
          type="submit"
          variant={isChanged ? 'primary' : 'ghost'}
          size="md"
          disabled={saving || !isChanged}
          className="w-full sm:w-auto"
          leftIcon={
            saving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )
          }
        >
          {saving ? tr.ui.loading : tr.ui.save}
        </Button>
      </form>
    </HudPanel>
  );
}
