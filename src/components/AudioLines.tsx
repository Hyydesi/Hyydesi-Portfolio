/**
 * The audio-lines mark in the nav.
 *
 * Ported from the reference component, which drives it with Motion; this
 * project carries no animation dependency, so the same thing is done in CSS.
 * The reference morphs each bar's `d` between two vertical lines that share a
 * centre, which is a scale on the Y axis — the factors below are the ratios of
 * those two lengths, and the durations are the reference's own.
 *
 * The reference waits for a hover; this one runs continuously, since it reads
 * as a sound indicator rather than a control.
 */
export function AudioLines({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`audio-lines ${className}`}
    >
      <line x1="2" y1="10" x2="2" y2="13" />
      <line x1="6" y1="6" x2="6" y2="17" />
      <line x1="10" y1="3" x2="10" y2="21" />
      <line x1="14" y1="8" x2="14" y2="15" />
      <line x1="18" y1="5" x2="18" y2="18" />
      <line x1="22" y1="10" x2="22" y2="13" />
    </svg>
  );
}
