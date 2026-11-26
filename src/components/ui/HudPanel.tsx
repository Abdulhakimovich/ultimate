'use client';

import type { HTMLAttributes, ReactNode } from 'react';

export interface HudPanelProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  chamfer?: 'none' | 'md' | 'hero';
  interactive?: boolean;
  accentBorder?: boolean;
  glow?: boolean;
  cornerTick?: boolean;
  as?: 'div' | 'section' | 'article';
  innerClassName?: string;
}

/**
 * Core sharp-edged HUD surface panel.
 * Supports 0-radius bordered cards with top-left electric corner ticks
 * as well as 1px chamfered outer-frame hero/callout panels.
 */
export default function HudPanel({
  children,
  chamfer = 'none',
  interactive = false,
  accentBorder = false,
  glow = false,
  cornerTick = true,
  as = 'div',
  className = '',
  innerClassName = '',
  style,
  ...rest
}: HudPanelProps) {
  const Tag = as;

  if (chamfer !== 'none') {
    const outerClip = chamfer === 'hero' ? 'clip-chamfer-hero' : 'clip-chamfer-md';
    const innerClip = chamfer === 'hero' ? 'clip-chamfer-hero-inner' : 'clip-chamfer-md-inner';
    const frameBg = accentBorder
      ? 'linear-gradient(135deg, var(--electric) 0%, var(--electric-fill) 55%, var(--electric-deep) 100%)'
      : 'linear-gradient(135deg, var(--electric) 0%, var(--line-strong) 42%, var(--line) 100%)';

    const wrapper = (
      <Tag
        className={`${outerClip} p-[1px] ${className}`}
        style={{ background: frameBg, ...style }}
        {...rest}
      >
        <div
          className={`relative ${innerClip} bg-[var(--panel)] w-full h-full ${innerClassName}`}
        >
          {cornerTick && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 z-10 w-[18px] h-[2px] bg-[var(--electric)]"
              style={{ boxShadow: '0 0 8px var(--glow)' }}
            />
          )}
          {children}
        </div>
      </Tag>
    );

    if (glow) {
      return <div className="glow-electric">{wrapper}</div>;
    }
    return wrapper;
  }

  return (
    <Tag
      className={[
        cornerTick ? 'hud-panel' : 'relative bg-[var(--panel)] border border-[var(--line)]',
        interactive ? 'surface-card-interactive' : '',
        accentBorder ? 'border-[var(--electric)]' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        ...(accentBorder ? { boxShadow: '0 0 18px var(--glow-soft)' } : {}),
        ...style,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
