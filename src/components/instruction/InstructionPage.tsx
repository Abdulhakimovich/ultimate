'use client';

import { BookOpen, Sparkles, Info } from 'lucide-react';
import { useLanguageStore } from '@/store/languageStore';
import { instructionContent } from '@/lib/instruction-content';
import HudPanel from '@/components/ui/HudPanel';
import IconSquare from '@/components/ui/IconSquare';
import FAQAccordion from './FAQAccordion';

/**
 * Concise Atomic Habits User Guide:
 * 1) Chamfered Hero title + intro
 * 2) 4 numbered step cards with chamfered electric squares
 * 3) 4 rules in a 2x2 grid + electric "Never miss twice" info strip
 * 4) Chamfered electric-bordered Book card (no link, no cover image)
 * 5) 4-item FAQ accordion
 */
export default function InstructionPage() {
  const language = useLanguageStore((s) => s.language);
  const content = instructionContent[language] || instructionContent.en;

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      {/* 1. Hero */}
      <HudPanel chamfer="hero" glow innerClassName="relative p-6 sm:p-9 text-center overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(480px 180px at 50% 0%, var(--glow-soft), transparent 72%)',
          }}
        />
        <div className="relative z-10 space-y-3.5 max-w-xl mx-auto">
          <div className="flex justify-center">
            <IconSquare size="xl" active chamfer>
              <Sparkles size={22} />
            </IconSquare>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-[-0.02em] text-[var(--text)]">
            {content.title}
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--text-2)]">
            {content.intro}
          </p>
        </div>
      </HudPanel>

      {/* 2. Get started (4 numbered step cards) */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-lg tracking-[-0.01em] text-[var(--text)]">
          {content.stepsTitle}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {content.steps.map((step, idx) => (
            <HudPanel key={idx} className="p-5 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <IconSquare size="md" active chamfer>
                  <span className="font-display text-sm font-bold tabular-nums">
                    {idx + 1}
                  </span>
                </IconSquare>
                <h3 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
                  {step.title}
                </h3>
              </div>

              <p className="text-sm leading-relaxed text-[var(--text-2)]">
                {step.text}
              </p>
            </HudPanel>
          ))}
        </div>
      </section>

      {/* 3. The 4 rules (2x2 grid) + Electric Info Strip */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-lg tracking-[-0.01em] text-[var(--text)]">
          {content.lawsTitle}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {content.laws.map((law, idx) => (
            <HudPanel key={idx} className="p-5 space-y-2">
              <h3 className="font-display font-bold text-base tracking-[-0.01em] text-[var(--text)]">
                {law.name}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-2)]">
                {law.text}
              </p>
            </HudPanel>
          ))}
        </div>

        {/* Highlighted "Never miss twice" electric info strip (never amber/yellow) */}
        <div className="border border-[var(--line-strong)] bg-[var(--glow-soft)] px-4 sm:px-5 py-4 flex items-start gap-3.5">
          <Info size={18} className="shrink-0 mt-0.5 text-[var(--electric-text)]" />
          <p className="text-sm font-medium leading-relaxed text-[var(--text)]">
            {content.tip}
          </p>
        </div>
      </section>

      {/* 4. Book card (chamfered electric border, BookOpen icon, no link, no cover image) */}
      <section aria-label={content.book.title}>
        <HudPanel chamfer="md" accentBorder glow innerClassName="p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5 flex-1">
              <span className="block font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--electric-text)]">
                {content.book.eyebrow}
              </span>

              <h2 className="font-display font-bold text-xl sm:text-2xl tracking-[-0.015em] text-[var(--text)]">
                {content.book.title}
              </h2>

              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-2)]">
                {content.book.author}
              </p>

              <p className="text-sm leading-relaxed pt-2 text-[var(--text-2)]">
                {content.book.text}
              </p>
            </div>

            <IconSquare size="xl" active chamfer>
              <BookOpen size={22} />
            </IconSquare>
          </div>
        </HudPanel>
      </section>

      {/* 5. FAQ Accordion */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-lg tracking-[-0.01em] text-[var(--text)]">
          {content.faqTitle}
        </h2>

        <FAQAccordion items={content.faq} />
      </section>
    </div>
  );
}
