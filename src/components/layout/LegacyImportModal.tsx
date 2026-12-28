'use client';

import { useState, useEffect } from 'react';
import { Sparkles, Download, Loader2, AlertCircle, RotateCcw } from 'lucide-react';
import { getProfile } from '@/lib/data/profile';
import { getHabits } from '@/lib/data/habits';
import {
  getLegacyDataSummary,
  importLegacyData,
  skipLegacyImport,
  type LegacyDataSummary,
} from '@/lib/legacy-import';
import { useHabitsStore } from '@/store/habitsStore';
import { usePlannerStore } from '@/store/plannerStore';
import { useLanguageStore } from '@/store/languageStore';
import { useToastStore } from '@/stores/toastStore';
import Modal from '@/components/ui/Modal';
import IconSquare from '@/components/ui/IconSquare';
import Button from '@/components/ui/Button';

export default function LegacyImportModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [summary, setSummary] = useState<LegacyDataSummary | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const language = useLanguageStore((s) => s.language);
  const loadHabits = useHabitsStore((s) => s.loadHabits);
  const loadCompletions = useHabitsStore((s) => s.loadCompletions);
  const loadMonthlyGoal = useHabitsStore((s) => s.loadMonthlyGoal);
  const currentMonth = useHabitsStore((s) => s.currentMonth);
  const loadWeekData = usePlannerStore((s) => s.loadWeekData);

  useEffect(() => {
    let isCancelled = false;

    async function checkImportEligibility() {
      try {
        const profile = await getProfile();
        if (isCancelled || !profile) return;
        if (profile.local_import_done_at) return;

        const existingHabits = await getHabits();
        if (isCancelled || existingHabits.length > 0) return;

        const legacySummary = getLegacyDataSummary();
        if (legacySummary.hasData) {
          setSummary(legacySummary);
          setIsOpen(true);
        }
      } catch (err) {
        console.error('Failed to check import eligibility:', err);
      }
    }

    checkImportEligibility();
    return () => {
      isCancelled = true;
    };
  }, []);

  const handleImport = async () => {
    if (isImporting) return;
    setIsImporting(true);
    setImportError(null);
    try {
      await importLegacyData();
      useToastStore.getState().addToast({
        message:
          language === 'ru'
            ? 'Данные успешно импортированы в ваш аккаунт!'
            : language === 'uz'
              ? "Ma’lumotlar hisobingizga muvaffaqiyatli yuklandi!"
              : 'Data successfully imported to your account!',
        variant: 'success',
      });
      await loadHabits();
      await loadCompletions(currentMonth.getFullYear(), currentMonth.getMonth() + 1);
      await loadMonthlyGoal(currentMonth.getFullYear(), currentMonth.getMonth() + 1);
      await loadWeekData();
      setIsOpen(false);
    } catch (err: unknown) {
      console.error('Import failed:', err);
      setImportError(
        language === 'ru'
          ? 'Проверьте подключение и повторите попытку.'
          : language === 'uz'
            ? 'Internet aloqasini tekshirib, qayta urinib ko‘ring.'
            : 'Check your connection and try again.',
      );
      useToastStore.getState().addToast({
        message:
          language === 'ru'
            ? 'Ошибка импорта данных'
            : language === 'uz'
              ? "Ma’lumotlarni yuklashda xatolik yuz berdi"
              : 'Failed to import data',
        variant: 'error',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleSkip = async () => {
    if (isImporting) return;
    try {
      await skipLegacyImport();
      // With the offer declined, an empty account can get its starter habits
      await loadHabits();
    } catch (err) {
      console.error('Failed to skip import:', err);
    }
    setIsOpen(false);
  };

  if (!isOpen || !summary) return null;

  const titleText =
    language === 'ru'
      ? 'Найдены локальные данные'
      : language === 'uz'
        ? "Lokal ma’lumotlar topildi"
        : 'Local browser data found';

  const bodyText =
    language === 'ru'
      ? `В этом браузере найдены данные (привычки: ${summary.habitsCount}, отметки: ${summary.completionsCount}, задачи: ${summary.tasksCount}). Импортировать их в ваш аккаунт?`
      : language === 'uz'
        ? `Ushbu brauzerda ${summary.habitsCount} ta odat, ${summary.completionsCount} ta bajarilish va ${summary.tasksCount} ta vazifa topildi. Ular hisobingizga import qilinsinmi?`
        : `We found data saved in this browser (habits: ${summary.habitsCount}, check-ins: ${summary.completionsCount}, tasks: ${summary.tasksCount}). Import it into your account?`;

  const importBtnText = importError
    ? language === 'ru'
      ? 'Повторить'
      : language === 'uz'
        ? 'Qayta urinish'
        : 'Retry'
    : language === 'ru'
      ? 'Импортировать'
      : language === 'uz'
        ? 'Import qilish'
        : 'Import';

  const skipBtnText =
    language === 'ru' ? 'Пропустить' : language === 'uz' ? "O‘tkazib yuborish" : 'Skip';

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isImporting) setIsOpen(false);
      }}
      title={titleText}
      size="md"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <IconSquare size="md">
            <Sparkles size={18} />
          </IconSquare>
          <p className="text-sm text-[var(--text-2)] leading-relaxed">{bodyText}</p>
        </div>

        {importError && (
          <div className="p-3 border border-[var(--line-strong)] bg-[var(--glow-soft)] flex items-start gap-2.5 text-xs text-[var(--text)]">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-[var(--electric-text)]" />
            <div className="flex-1">
              <p className="font-semibold">
                {language === 'ru'
                  ? 'Ошибка импорта'
                  : language === 'uz'
                    ? 'Import xatoligi'
                    : 'Import failed'}
              </p>
              <p className="text-[var(--text-2)] mt-0.5">{importError}</p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="ghost" size="sm" onClick={handleSkip} disabled={isImporting}>
            {skipBtnText}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleImport}
            disabled={isImporting}
            leftIcon={
              isImporting ? (
                <Loader2 size={14} className="animate-spin" />
              ) : importError ? (
                <RotateCcw size={14} />
              ) : (
                <Download size={14} />
              )
            }
          >
            {isImporting
              ? language === 'ru'
                ? 'Импорт...'
                : language === 'uz'
                  ? 'Import qilinmoqda...'
                  : 'Importing...'
              : importBtnText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
