'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import HudPanel from '@/components/ui/HudPanel';

interface Props {
  items: { q: string; a: string }[];
}

/**
 * Sharp 0-radius HUD FAQ accordion with electric accent expanders.
 */
export default function FAQAccordion({ items }: Props) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <HudPanel className="overflow-hidden divide-y divide-[var(--line)]">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const buttonId = `faq-btn-${index}`;
        const panelId = `faq-panel-${index}`;

        return (
          <div key={index}>
            <button
              id={buttonId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggle(index)}
              className="w-full min-h-[52px] flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold transition-colors cursor-pointer"
              style={{
                color: 'var(--text)',
                background: isOpen ? 'var(--raised)' : 'transparent',
              }}
            >
              <span>{item.q}</span>
              <span
                className="w-7 h-7 flex items-center justify-center shrink-0 border transition-all duration-150"
                style={{
                  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  background: isOpen ? 'var(--glow-soft)' : 'var(--raised)',
                  borderColor: isOpen ? 'var(--electric)' : 'var(--line-strong)',
                  color: isOpen ? 'var(--electric-text)' : 'var(--muted)',
                }}
              >
                <ChevronDown size={15} />
              </span>
            </button>

            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className="px-5 pb-4 pt-1 text-sm leading-relaxed text-[var(--text-2)] bg-[var(--raised)]"
              >
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </HudPanel>
  );
}
