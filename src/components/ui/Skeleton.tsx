interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  /** Kept for API compatibility; UI enforces strict 0 border-radius. */
  rounded?: string;
}

/**
 * Sharp 0-radius electric shimmer skeleton loader.
 */
export default function Skeleton({ className = '', width, height }: SkeletonProps) {
  return (
    <div
      className={`skeleton-shimmer rounded-none border border-[var(--line)] ${className}`}
      style={{
        width: width ?? '100%',
        height: height ?? '100%',
        minHeight:
          typeof height === 'number'
            ? height
            : typeof height === 'string'
              ? height
              : '20px',
      }}
      aria-hidden="true"
    />
  );
}
