import { letterStrokes, letteringViewBox, timeline, writeTiming } from "@/data/lettering";

/**
 * "I was created to create".
 *
 * `animated` draws it on one marker stroke at a time: each stroke gets a mask
 * holding the pen path, stroked thick and grown with `stroke-dashoffset` so
 * the ink appears along the line the hand actually travelled, plus the
 * stroke's own shape fading in over the last moment to fill the corners a
 * straight pen path sweeps past. Because a mask belongs to one stroke and is
 * only ever applied to that stroke, the pen can be stroked far wider than the
 * ink without bleeding into a neighbour.
 *
 * The ink is ~50KB of path data, so the animated form defines each shape once
 * and `<use>`s it for both the mask and the ink, and the static form collapses
 * all 32 strokes into a single path — the difference is a hundred kilobytes of
 * document either way.
 *
 * `id` must be unique per animated instance; two sharing one id would share
 * the masks and therefore the animation.
 */
export function CreatedToCreate({
  id = "lettering",
  animated = true,
}: {
  id?: string;
  animated?: boolean;
}) {
  const { width, height } = letteringViewBox;

  if (!animated) {
    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="size-full"
        role="img"
        aria-label="I was created to create"
      >
        <path d={letterStrokes.map((s) => s.d).join("")} fill="var(--color-ink)" />
      </svg>
    );
  }

  const { strokes } = timeline();

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="size-full"
      role="img"
      aria-label="I was created to create"
    >
      <defs>
        {strokes.map((s, i) => (
          <path key={s.id} id={`${id}-ink-${i}`} d={s.d} />
        ))}
        {strokes.map((s, i) => (
          <mask
            key={s.id}
            id={`${id}-mask-${i}`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={width}
            height={height}
          >
            <path
              d={s.pen}
              pathLength={1}
              fill="none"
              stroke="#fff"
              strokeWidth={s.penWidth * 1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="lettering-pen"
              style={{
                animationDelay: `${s.start.toFixed(3)}s`,
                animationDuration: `${s.duration.toFixed(3)}s`,
              }}
            />
            <use
              href={`#${id}-ink-${i}`}
              fill="#fff"
              className="lettering-settle"
              style={{
                animationDelay: `${(s.start + s.duration * 0.72).toFixed(3)}s`,
                animationDuration: `${writeTiming.settle}s`,
              }}
            />
          </mask>
        ))}
      </defs>

      {strokes.map((s, i) => (
        <use
          key={s.id}
          href={`#${id}-ink-${i}`}
          fill="var(--color-ink)"
          mask={`url(#${id}-mask-${i})`}
        />
      ))}
    </svg>
  );
}
