'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { WifiOff, CheckCircle2 } from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';

function subscribeOnlineStatus(callback: () => void): () => void {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot(): boolean {
  return typeof navigator !== 'undefined' ? navigator.onLine : true;
}

function getOnlineServerSnapshot(): boolean {
  return true;
}

/**
 * Registers the PWA service worker and renders crisp 0-radius connectivity status banners.
 */
export default function PwaProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getOnlineServerSnapshot,
  );
  const [showReconnected, setShowReconnected] = useState(false);
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handleOnline = () => {
      setShowReconnected(true);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setShowReconnected(false), 3500);
    };

    window.addEventListener('online', handleOnline);

    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('/sw.js').catch((err) => {
          console.warn('[PWA] Service Worker registration failed:', err);
        });
      } else {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      if (timer) clearTimeout(timer);
    };
  }, []);

  return (
    <>
      {children}

      {!isOnline && (
        <aside
          role="status"
          aria-live="polite"
          className="hud-panel fixed bottom-[calc(88px+env(safe-area-inset-bottom,0px))] md:bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 border border-[var(--line-strong)] bg-[var(--panel)] text-[var(--text)] shadow-xl no-print"
        >
          <WifiOff size={15} className="text-[var(--weekend)] shrink-0" />
          <span className="text-xs font-semibold whitespace-nowrap">
            {tr.ui.offlineMode}
          </span>
        </aside>
      )}

      {isOnline && showReconnected && (
        <aside
          role="status"
          aria-live="polite"
          className="hud-panel fixed bottom-[calc(88px+env(safe-area-inset-bottom,0px))] md:bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 border border-[var(--electric)] bg-[var(--panel)] text-[var(--text)] shadow-xl no-print"
        >
          <CheckCircle2
            size={15}
            className="text-[var(--electric-text)] shrink-0"
          />
          <span className="text-xs font-semibold whitespace-nowrap">
            {tr.ui.onlineRestored}
          </span>
        </aside>
      )}
    </>
  );
}
