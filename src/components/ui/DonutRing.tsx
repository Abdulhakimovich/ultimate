'use client';

import Ring from './Ring';

interface DonutSegment {
  value: number;
  color: string;
}

interface DonutRingBaseProps {
  size?: number;
  strokeWidth?: number;
  animated?: boolean;
  className?: string;
}

interface DonutRingSingleProps extends DonutRingBaseProps {
  percentage: number;
  color?: string;
  backgroundColor?: string;
  segments?: never;
}

interface DonutRingMultiProps extends DonutRingBaseProps {
  segments: DonutSegment[];
  percentage?: never;
  color?: never;
  backgroundColor?: string;
}

type DonutRingProps = DonutRingSingleProps | DonutRingMultiProps;

/**
 * Compatibility wrapper forwarding progress rings to the sharp HUD segmented Ring component.
 */
export default function DonutRing(props: DonutRingProps) {
  const { size = 80, strokeWidth, animated = true, className = '' } = props;

  const pct = props.segments
    ? props.segments.reduce((sum, seg) => sum + seg.value, 0)
    : (props.percentage ?? 0);

  return (
    <Ring
      percentage={pct}
      size={size}
      strokeWidth={strokeWidth}
      animated={animated}
      className={className}
    />
  );
}
