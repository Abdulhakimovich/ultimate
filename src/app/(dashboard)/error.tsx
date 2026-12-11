'use client';

import { useEffect } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import HudPanel from '@/components/ui/HudPanel';
import Button from '@/components/ui/Button';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';

/**
 * Dashboard route error boundary styled as a concise HUD info strip (never a full-page red screen).
 */
export default function DashboardError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  useEffect(() => {
    console.error('[DashboardError]', error);
  }, [error]);

  return (
    <div className="py-10 max-w-2xl mx-auto">
      <HudPanel cornerTick className="p-6 sm:p-8">
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[var(--danger)]/45 bg-[var(--danger-soft)] p-4 sm:p-5"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertCircle
              size={20}
              className="shrink-0 text-[var(--danger)] mt-0.5"
            />
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.08em] text-[var(--text)]">
                {tr.ui.errorTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
                {tr.ui.errorDesc}
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => retry()}
            leftIcon={<RotateCcw size={14} />}
            className="shrink-0"
          >
            {tr.ui.retry}
          </Button>
        </div>
      </HudPanel>
    </div>
  );
}
