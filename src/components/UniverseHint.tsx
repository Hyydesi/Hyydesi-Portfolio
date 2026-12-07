"use client";

/**
 * What greets the reader on /universe: the field dimmed under a dark layer,
 * and over it, in the middle, a hand that presses, drags across and lets go,
 * with the line that says what to do — drag to explore — and, smaller, that a
 * picture opens with a click (a tap, where nothing hovers).
 *
 * It takes the press itself, so a click on it never opens the picture under
 * it, but lets the press on through to the field: a drag started on it moves
 * the field at once. It goes the moment the reader does anything — presses,
 * drags or scrolls — and doesn't come back.
 */
export function UniverseHint({ shown, onDismiss }: { shown: boolean; onDismiss: () => void }) {
  return (
    <div
      aria-hidden={!shown}
      onPointerDown={onDismiss}
      className="universe-hint absolute inset-0 flex flex-col items-center justify-center gap-6 bg-black/70 text-white transition-opacity duration-500"
      style={{ opacity: shown ? 1 : 0, pointerEvents: shown ? "auto" : "none" }}
    >
      <div className="relative h-[88px] w-[180px]">
        {/* The way it goes, a faint track under the hand. */}
        <svg
          viewBox="0 0 180 24"
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-6 w-full text-white/35"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M 30,12 L 150,12" strokeDasharray="2 6" />
          <path d="M 38,6 L 30,12 L 38,18" />
          <path d="M 142,6 L 150,12 L 142,18" />
        </svg>
        {/* The hand (Lucide's), pressing, dragging and letting go. */}
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="universe-hint-hand absolute top-0 left-1/2 -ml-6 size-12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2" />
          <path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2" />
          <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" />
          <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
        </svg>
      </div>
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="font-display text-[28px] leading-none normal-case sm:text-[36px]">Drag to explore</p>
        <p className="font-mono text-[14px] text-white/60">
          <span className="[@media(hover:none)]:hidden">Scroll to drift · Click a picture to open it</span>
          <span className="hidden [@media(hover:none)]:inline">Tap a picture to open it</span>
        </p>
      </div>
    </div>
  );
}
