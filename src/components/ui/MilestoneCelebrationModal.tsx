'use client';

import { Flame, Zap } from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';
import { formatDays } from '@/lib/utils/plural';
import Modal from './Modal';
import Tag from './Tag';
import IconSquare from './IconSquare';
import Button from './Button';

export interface MilestoneInfo {
  days: number;
  title: string;
  desc: string;
  icon: string;
}

interface MilestoneCelebrationModalProps {
  milestone: MilestoneInfo | null;
  onClose: () => void;
}

/**
 * Sharp chamfered milestone celebration dialog (no emoji chrome or rounded corners).
 */
export default function MilestoneCelebrationModal({
  milestone,
  onClose,
}: MilestoneCelebrationModalProps) {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);

  if (!milestone) return null;

  return (
    <Modal isOpen={Boolean(milestone)} onClose={onClose} size="sm">
      <div className="text-center space-y-5 pt-1">
        <div className="flex justify-center">
          <IconSquare size="xl" active chamfer>
            <Zap size={24} />
          </IconSquare>
        </div>

        <div className="space-y-2.5">
          <div className="flex justify-center">
            <Tag variant="electric">
              <Flame size={13} />
              <span>{formatDays(milestone.days, language, true)}</span>
            </Tag>
          </div>

          <h3 className="font-display text-xl font-bold tracking-[-0.01em] text-[var(--text)]">
            {milestone.title}
          </h3>

          <p className="text-sm text-[var(--text-2)] leading-relaxed">
            {milestone.desc}
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          fullWidth
          onClick={onClose}
        >
          {tr.milestones.continueJourney}
        </Button>
      </div>
    </Modal>
  );
}
