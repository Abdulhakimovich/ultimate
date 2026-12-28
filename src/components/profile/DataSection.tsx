'use client';

import { useState } from 'react';
import { Database, Download, Loader2 } from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { useToastStore } from '@/stores/toastStore';
import { t } from '@/lib/i18n';
import { toDateString } from '@/lib/utils/dates';
import { getProfile } from '@/lib/data/profile';
import { getAllHabits } from '@/lib/data/habits';
import { getAllCompletions } from '@/lib/data/completions';
import { getAllGoals } from '@/lib/data/goals';
import { getAllTasks } from '@/lib/data/tasks';
import { getAllEntries } from '@/lib/data/entries';
import HudPanel from '@/components/ui/HudPanel';
import Button from '@/components/ui/Button';

/**
 * Full account JSON export section.
 */
export default function DataSection() {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);
  const addToast = useToastStore((s) => s.addToast);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const [profile, habits, completions, goals, tasks, entries] =
        await Promise.all([
          getProfile(),
          getAllHabits(),
          getAllCompletions(),
          getAllGoals(),
          getAllTasks(),
          getAllEntries(),
        ]);

      const exportPayload = {
        app: 'Ultimate Habit Tracker',
        version: 1,
        exported_at: new Date().toISOString(),
        profile,
        habits,
        completions,
        monthly_goals: goals,
        tasks,
        daily_entries: entries,
      };

      const jsonStr = JSON.stringify(exportPayload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const todayStr = toDateString(new Date());
      const link = document.createElement('a');
      link.href = url;
      link.download = `ultimate-export-${todayStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      addToast({ message: tr.profile.dataDownloaded, variant: 'success' });
    } catch (err) {
      console.error('Data export error:', err);
      addToast({ message: tr.profile.dataDownloadError, variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <HudPanel className="p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <Database size={16} className="text-[var(--electric-text)]" />
        <h2 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
          {tr.profile.dataTitle}
        </h2>
      </div>

      <p className="text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
        {tr.profile.downloadData}
      </p>

      <Button
        variant="ghost"
        size="md"
        disabled={exporting}
        onClick={handleExport}
        className="w-full sm:w-auto"
        leftIcon={
          exporting ? (
            <Loader2 size={15} className="animate-spin text-[var(--electric-text)]" />
          ) : (
            <Download size={15} className="text-[var(--electric-text)]" />
          )
        }
      >
        {exporting ? tr.profile.downloadingData : tr.profile.downloadData}
      </Button>
    </HudPanel>
  );
}
