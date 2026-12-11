'use client';

import { useEffect, useCallback, type ReactNode } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { useToastStore, type ToastVariant, type ToastItem } from '@/stores/toastStore';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';

const variantStyles: Record<
  ToastVariant,
  { accentColor: string; icon: ReactNode }
> = {
  success: {
    accentColor: 'var(--electric)',
    icon: <CheckCircle size={18} className="shrink-0 text-[var(--electric-text)]" />,
  },
  error: {
    accentColor: 'var(--danger)',
    icon: <AlertCircle size={18} className="shrink-0 text-[var(--danger)]" />,
  },
  info: {
    accentColor: 'var(--electric)',
    icon: <Info size={18} className="shrink-0 text-[var(--electric-text)]" />,
  },
};

function ToastCard({ toast, tr }: { toast: ToastItem; tr: ReturnType<typeof t> }) {
  const dismissToast = useToastStore((s) => s.dismissToast);
  const reducedMotion = useReducedMotion();
  const style = variantStyles[toast.variant];

  useEffect(() => {
    const timer = setTimeout(() => {
      dismissToast(toast.id);
    }, toast.duration ?? 4000);

    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, dismissToast]);

  const handleUndo = useCallback(() => {
    toast.onUndo?.();
    dismissToast(toast.id);
  }, [toast, dismissToast]);

  return (
    <motion.div
      layout
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 40 }}
      transition={{ duration: reducedMotion ? 0 : 0.16, ease: 'easeOut' }}
      className="pointer-events-auto relative flex items-center gap-3 rounded-none border border-[var(--line-strong)] bg-[var(--panel)] px-4 py-3"
      style={{
        borderLeftWidth: '3px',
        borderLeftColor: style.accentColor,
        boxShadow: 'var(--modal-shadow), 0 0 18px var(--glow-soft)',
      }}
      role="status"
      aria-live="polite"
    >
      {style.icon}

      <p className="flex-1 text-sm text-[var(--text)] leading-snug">{toast.message}</p>

      {toast.onUndo && (
        <button
          type="button"
          onClick={handleUndo}
          className="shrink-0 min-h-[36px] px-2.5 py-1 font-display text-xs font-bold uppercase tracking-[0.08em] text-[var(--electric-text)] hover:bg-[var(--glow-soft)] transition-colors cursor-pointer"
          aria-label={tr.ui.undoAction}
        >
          {tr.ui.undo}
        </button>
      )}

      <button
        type="button"
        onClick={() => dismissToast(toast.id)}
        className="shrink-0 inline-flex min-w-[36px] min-h-[36px] items-center justify-center rounded-none text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--raised)] transition-colors cursor-pointer"
        aria-label={tr.ui.dismissNotification}
      >
        <X size={15} />
      </button>
    </motion.div>
  );
}

/**
 * Sharp toast notification container positioned cleanly above mobile bottom navigation.
 */
export default function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  return (
    <div
      className="pointer-events-none fixed bottom-[calc(88px+env(safe-area-inset-bottom,0px))] md:bottom-5 left-1/2 -translate-x-1/2 sm:left-auto sm:right-5 sm:translate-x-0 z-50 flex flex-col-reverse gap-2 w-[calc(100%-2rem)] max-w-sm"
      aria-label={tr.ui.notifications}
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toastItem) => (
          <ToastCard key={toastItem.id} toast={toastItem} tr={tr} />
        ))}
      </AnimatePresence>
    </div>
  );
}
