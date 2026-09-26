/**
 * A string that types itself on once, left to right, with the character being
 * added held lighter for a beat — the same hand as TypedLines, played once and
 * left written out.
 *
 * It is CSS only (`.type-char` in globals.css), so it costs nothing to
 * re-render and starts from the first paint rather than from hydration. It
 * waits for `data-typing` on an ancestor, and every delay is counted from that
 * ancestor's `--enter`, so a whole screen of these can be held and released
 * together.
 *
 * The characters are hidden from assistive tech and the string is given to it
 * whole instead, so it is read as words rather than spelled out.
 */
export function TypeOn({
  text,
  at = 0,
  step = 30,
}: {
  text: string;
  /** When the first character lands, in ms after `--enter`. */
  at?: number;
  /** Time between characters, in ms. */
  step?: number;
}) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {[...text].map((ch, i) => (
          <span
            key={i}
            className="type-char"
            style={{
              animationDelay: `calc(var(--enter, 0ms) + ${Math.round(at + i * step)}ms)`,
              animationDuration: `${step * 2}ms`,
            }}
          >
            {ch}
          </span>
        ))}
      </span>
    </>
  );
}

/** When a string started at `at` has finished typing. */
export const typedBy = (text: string, at: number, step = 30) => at + text.length * step;
