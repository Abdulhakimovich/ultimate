'use client';

import { useState } from 'react';
import { AlertTriangle, Trash2, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useLanguageStore } from '@/store/languageStore';
import { useToastStore } from '@/stores/toastStore';
import { useSignOut } from '@/hooks/useSignOut';
import { t } from '@/lib/i18n';
import Modal from '@/components/ui/Modal';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';

interface Props {
  email: string | null;
}

/**
 * Danger zone card (uses --danger outline strictly for destructive account deletion)
 * with typed-email confirmation modal invoking delete_my_account RPC.
 */
export default function DangerSection({ email }: Props) {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);
  const addToast = useToastStore((s) => s.addToast);
  const signOut = useSignOut();

  const [modalOpen, setModalOpen] = useState(false);
  const [typedEmail, setTypedEmail] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canConfirm = email
    ? typedEmail.trim().toLowerCase() === email.trim().toLowerCase()
    : false;

  const handleDeleteAccount = async () => {
    if (!canConfirm) {
      setError(tr.profile.deleteAccountEmailMismatch);
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc('delete_my_account');

      if (rpcError) {
        console.error('delete_my_account RPC error:', rpcError);
        setError(rpcError.message || tr.profile.deleteAccountError);
        addToast({
          message: rpcError.message || tr.profile.deleteAccountError,
          variant: 'error',
        });
        setDeleting(false);
        return;
      }

      addToast({ message: tr.profile.deleteAccountSuccess, variant: 'success' });
      setModalOpen(false);
      await signOut();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : tr.profile.deleteAccountError;
      setError(msg);
      addToast({ message: msg, variant: 'error' });
      setDeleting(false);
    }
  };

  return (
    <div className="relative rounded-none border border-[var(--danger)] bg-[var(--danger-soft)] p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5 text-[var(--danger)]">
        <AlertTriangle size={16} />
        <h2 className="font-display font-bold text-base tracking-[-0.01em]">
          {tr.profile.dangerTitle}
        </h2>
      </div>

      <p className="text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
        {tr.profile.deleteAccountWarning}
      </p>

      <Button
        variant="danger"
        size="md"
        className="w-full sm:w-auto"
        onClick={() => {
          setTypedEmail('');
          setError(null);
          setModalOpen(true);
        }}
        leftIcon={<Trash2 size={14} />}
      >
        {tr.profile.deleteAccount}
      </Button>

      <Modal
        isOpen={modalOpen}
        onClose={() => {
          if (!deleting) setModalOpen(false);
        }}
        title={tr.profile.deleteAccountConfirm}
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
            {tr.profile.deleteAccountWarning}
          </p>

          {email && (
            <Field
              type="email"
              label={`${tr.profile.deleteAccountTypeEmail} ${email}`}
              value={typedEmail}
              onChange={(e) => {
                setTypedEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder={email}
              error={error ?? undefined}
            />
          )}

          {!email && error && (
            <p className="text-xs font-medium text-[var(--danger)]">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={deleting}
              onClick={() => setModalOpen(false)}
            >
              {tr.ui.cancel}
            </Button>

            <Button
              variant="danger"
              size="sm"
              disabled={deleting || !canConfirm}
              onClick={handleDeleteAccount}
              leftIcon={
                deleting ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Trash2 size={14} />
                )
              }
            >
              {deleting ? tr.ui.loading : tr.profile.deleteAccount}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
