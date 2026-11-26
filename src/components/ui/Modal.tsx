'use client';

import { useEffect, useRef, useCallback, type ReactNode } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';

type ModalSize = 'sm' | 'md' | 'lg';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: ModalSize;
}

const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useFocusTrap(containerRef: React.RefObject<HTMLDivElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return;

    const container = containerRef.current;
    if (!container) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusableElements = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab' || !container) return;
      const focusable = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [active, containerRef]);
}

/**
 * Sharp 0-radius HUD modal dialog with top-left electric corner tick and accessible focus trap.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);
  const reducedMotion = useReducedMotion();

  useFocusTrap(panelRef, isOpen);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (!isOpen) return;
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  const duration = reducedMotion ? 0 : 0.16;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            key="modal-backdrop"
            className="absolute inset-0 backdrop-blur-sm"
            style={{ background: 'rgba(1, 2, 8, 0.78)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration }}
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            key="modal-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title ?? tr.ui.dialog}
            className={`hud-panel relative z-10 w-full ${sizeClasses[size]} rounded-none p-5 sm:p-6 max-h-[90vh] overflow-y-auto`}
            style={{
              background: 'var(--panel)',
              border: '1px solid var(--line-strong)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.55), 0 0 24px var(--glow-soft)',
            }}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration, ease: 'easeOut' }}
          >
            {title ? (
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-[var(--line)] pb-3.5">
                <h2 className="font-display text-lg font-bold tracking-[-0.01em] text-[var(--text)]">
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-w-[40px] min-h-[40px] items-center justify-center rounded-none border border-transparent text-[var(--muted)] hover:border-[var(--line-strong)] hover:bg-[var(--raised)] hover:text-[var(--text)] transition-colors cursor-pointer"
                  aria-label={tr.ui.close}
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="absolute right-3 top-3 inline-flex min-w-[40px] min-h-[40px] items-center justify-center rounded-none text-[var(--muted)] hover:bg-[var(--raised)] hover:text-[var(--text)] transition-colors cursor-pointer"
                aria-label={tr.ui.close}
              >
                <X size={18} />
              </button>
            )}

            <div>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
