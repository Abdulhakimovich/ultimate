'use client';

import { useState } from 'react';
import { Shield, Lock, Eye, EyeOff, Loader2, LogOut } from 'lucide-react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { useLanguageStore } from '@/store/languageStore';
import { useToastStore } from '@/stores/toastStore';
import { useSignOut } from '@/hooks/useSignOut';
import { MIN_PASSWORD_LENGTH } from '@/lib/constants';
import { t } from '@/lib/i18n';
import { authErrorMessage } from '@/lib/errors';
import HudPanel from '@/components/ui/HudPanel';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';

interface Props {
  user: SupabaseUser | null;
}

/**
 * Security section: password change form (min 8 chars via Field) and neutral ghost Sign Out action.
 */
export default function SecuritySection({ user }: Props) {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);
  const addToast = useToastStore((s) => s.addToast);
  const signOut = useSignOut();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isEmailUser = Boolean(
    user?.identities?.some((id) => id.provider === 'email') ||
      (user?.app_metadata?.providers &&
        Array.isArray(user.app_metadata.providers) &&
        user.app_metadata.providers.includes('email')) ||
      user?.app_metadata?.provider === 'email',
  );

  if (!isEmailUser) {
    return null;
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(tr.profile.passwordMinLength);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(tr.profile.passwordMismatch);
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        setError(authErrorMessage(updateError, language));
        return;
      }

      addToast({ message: tr.profile.passwordChanged, variant: 'success' });
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      setError(authErrorMessage(err, language));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  return (
    <HudPanel className="p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-2.5">
        <Shield size={16} className="text-[var(--electric-text)]" />
        <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
          {tr.profile.securityTitle}
        </h2>
      </div>

      <form onSubmit={handlePasswordChange} className="space-y-4">
        <Field
          type={showPassword ? 'text' : 'password'}
          label={tr.profile.newPassword}
          hint={tr.profile.passwordMinLength}
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            if (error) setError(null);
          }}
          placeholder={tr.profile.passwordPlaceholder}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="inline-flex min-w-[40px] min-h-[40px] items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              aria-label={showPassword ? tr.auth.hidePassword : tr.auth.showPassword}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
        />

        <Field
          type={showPassword ? 'text' : 'password'}
          label={tr.profile.confirmPassword}
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (error) setError(null);
          }}
          placeholder={tr.profile.passwordPlaceholder}
          error={error ?? undefined}
        />

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={loading || !newPassword}
          className="w-full sm:w-auto"
          leftIcon={
            loading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Lock size={14} />
            )
          }
        >
          {loading ? tr.ui.loading : tr.profile.changePassword}
        </Button>
      </form>

      <div className="pt-4 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs text-[var(--text-2)]">{tr.ui.signOut}</span>
        <Button
          variant="ghost"
          size="sm"
          disabled={signingOut}
          onClick={handleSignOut}
          className="w-full sm:w-auto"
          leftIcon={
            signingOut ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <LogOut size={14} />
            )
          }
        >
          {tr.ui.signOut}
        </Button>
      </div>
    </HudPanel>
  );
}
