"use client";

import { useEffect, useState } from "react";

/**
 * The instrument overlay round the heart: a reticle of hairline rings and
 * arcs, a degree scale, crosshairs on its axes, leader lines out to readouts
 * (a pulse, pressure and the like) and small tech marks, after the HUD
 * references, sitting faintly behind the heart. Laid out on the heart plate's
 * 1125×1400 frame. HeartCallouts, below, are the labels in front of it.
 *
 * It moves: the rings turn at different speeds and directions, the dotted
 * arcs crawl, a scan line sweeps down over the heart, the leader lines draw
 * themselves in, small marks blink and the numbers race. The inner arcs and
 * the pulse readout follow the heart's beat through `--beat` (0–1), which
 * the heart's render loop sets on the plate.
 *
 * The motion lives in globals.css (`.hud-*`) and stops for reduced motion.
 */

const C = { x: 562, y: 640 };

/** An SVG arc path round the reticle's centre, angles in degrees (0 = right, clockwise). */
function arc(r: number, from: number, to: number) {
  const p = (a: number) => {
    const t = (a * Math.PI) / 180;
    return `${(C.x + r * Math.cos(t)).toFixed(1)} ${(C.y + r * Math.sin(t)).toFixed(1)}`;
  };
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${p(from)}A${r} ${r} 0 ${large} 1 ${p(to)}`;
}

/** Tick marks round the reticle between two angles. */
function ticks(
  r: number,
  from: number,
  to: number,
  step: number,
  long: number,
) {
  let d = "";
  for (let a = from, i = 0; a <= to + 1e-6; a += step, i++) {
    const t = (a * Math.PI) / 180;
    const len = i % long === 0 ? 18 : 8;
    const x1 = C.x + r * Math.cos(t),
      y1 = C.y + r * Math.sin(t);
    const x2 = C.x + (r + len) * Math.cos(t),
      y2 = C.y + (r + len) * Math.sin(t);
    d += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  return d;
}

/** How often the readings change, in ms. */
const TICK_MS = 90;

const pad = (n: number, w: number, d = 0) => n.toFixed(d).padStart(w, "0");

export function HeartHud({ play = true }: { play?: boolean }) {
  // Telemetry that ticks over about once a beat.
  const [v, setV] = useState({
    bpm: 57,
    prs: 0.73,
    ico: 100,
    emg: 2,
    o2: 98.4,
  });
  // The readings race (every 90ms) for the high-tech feel; the pulse moves
  // once a beat.
  useEffect(() => {
    if (!play) return;
    const fast = window.setInterval(() => {
      setV((o) => ({
        ...o,
        prs: Math.max(
          0.6,
          Math.min(0.86, o.prs + (Math.random() - 0.5) * 0.04),
        ),
        ico: 99 + Math.random() * 2,
        emg: Math.random() * 6,
        o2: 97.6 + Math.random() * 1.6,
      }));
    }, TICK_MS);
    const slow = window.setInterval(() => {
      setV((o) => ({ ...o, bpm: 55 + Math.round(Math.random() * 5) }));
    }, 1050);
    return () => {
      window.clearInterval(fast);
      window.clearInterval(slow);
    };
  }, [play]);

  const line = {
    stroke: "#a9a9a9",
    strokeWidth: 1,
    fill: "none",
    vectorEffect: "non-scaling-stroke",
  } as const;
  const ink = { ...line, stroke: "#8c8c8c" } as const;
  const text = "fill-[#6b6b6b] font-mono text-[26px] tracking-[0.08em] tabular-nums";
  const hot = "#ff6a1a";

  return (
    <svg
      viewBox="0 0 1125 1400"
      // Behind the heart, faint and drawn a little in from the plate's edge.
      className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible opacity-50"
      data-play={play ? "" : undefined}
    >
      <g
        transform={`translate(${C.x} ${C.y}) scale(0.84) translate(${-C.x} ${-C.y})`}
      >
        {/* the scan line, sweeping down over the heart */}
        <g className="hud-scan">
          <line
            x1={190}
            x2={935}
            y1={150}
            y2={150}
            {...line}
            stroke={hot}
            strokeOpacity={0.35}
          />
          <rect
            x={190}
            y={150}
            width={745}
            height={40}
            fill="url(#hud-scan-fade)"
          />
        </g>
        <defs>
          <linearGradient id="hud-scan-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={hot} stopOpacity={0.08} />
            <stop offset="1" stopColor={hot} stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* outer ring: thin arcs, heavier ones low on each side; turns slowly */}
        <g
          className="hud-spin"
          style={{ transformOrigin: `${C.x}px ${C.y}px` }}
        >
          <path d={arc(520, 205, 335)} {...line} />
          <path d={arc(520, 140, 168)} {...ink} strokeWidth={3} />
          <path d={arc(520, 12, 40)} {...ink} strokeWidth={3} />
          <path d={arc(520, 60, 120)} {...line} strokeDasharray="2 10" />
          <path d={`M${C.x - 6} ${C.y - 532}l6 -10l6 10z`} {...ink} />
        </g>

        {/* the degree scale down the left, turning the other way */}
        <g
          className="hud-spin-rev"
          style={{ transformOrigin: `${C.x}px ${C.y}px` }}
        >
          <path d={ticks(548, 118, 242, 4, 5)} {...line} />
          <path
            d={arc(470, 230, 310)}
            {...line}
            strokeDasharray="1 9"
            className="hud-crawl"
          />
          <path
            d={arc(470, 50, 130)}
            {...line}
            strokeDasharray="1 9"
            className="hud-crawl"
          />
        </g>

        {/* inner arcs, top and bottom: brighten and swell with each beat */}
        <g
          className="hud-beat"
          style={{ transformOrigin: `${C.x}px ${C.y}px` }}
        >
          <path d={arc(420, 240, 300)} {...ink} strokeWidth={4} stroke={hot} />
          <path d={arc(420, 70, 110)} {...ink} strokeWidth={2} stroke={hot} />
        </g>

        {/* axes: dotted verticals with crosshairs top and bottom, L / R marks */}
        <g {...line}>
          <path d={`M${C.x} 70v70M${C.x} 1180v90`} strokeDasharray="2 6" />
          <path
            d={`M${C.x - 9} 60h18M${C.x} 51v18M${C.x - 9} 1290h18M${C.x} 1281v18`}
          />
          <path d={`M60 ${C.y}h70M995 ${C.y}h70`} />
          <path d={`M130 ${C.y - 8}v16M995 ${C.y - 8}v16`} />
        </g>
        <text x={60} y={C.y - 22} className={text}>
          L
        </text>
        <text x={1046} y={C.y - 22} className={text}>
          R
        </text>

        {/* leader lines out to readouts; they draw in */}
        <g className="hud-draw">
          <path d="M770 395l60 -60h150" {...line} />
          <circle cx={984} cy={335} r={5} {...line} />
          <path d="M360 930H190" {...line} />
          <circle cx={185} cy={930} r={5} {...line} />
          <path d="M720 1000l70 70h160" {...line} />
        </g>
        <text x={850} y={318} className={text}>
          AO · {v.prs.toFixed(2)}
        </text>
        <text x={190} y={912} className={text}>
          RVS
        </text>
        <text x={800} y={1058} className={text}>
          O₂ {v.o2.toFixed(1)}%
        </text>

        {/* the pulse, top right: label and a big reading that flares on each beat */}
        <text x={880} y={170} className={text}>
          BPM
        </text>
        <text
          x={880}
          y={238}
          className="hud-beat-text fill-[#1c1c1c] font-mono text-[72px] tabular-nums"
        >
          {pad(v.bpm, 3)}
        </text>
        <path d="M880 258h150" {...line} />
        <path
          d="M880 258h150"
          {...ink}
          vectorEffect="none"
          strokeWidth={6}
          className="hud-meter"
          pathLength={1}
        />

        {/* readouts, top left */}
        <text x={110} y={170} className={text}>
          ICO {v.ico.toFixed(1)}
        </text>
        <text x={110} y={206} className={text}>
          EMG {pad(v.emg, 5, 1)}
        </text>
        <path d="M110 226h120" {...line} />

        {/* tick bars and small marks */}
        <g {...line}>
          <path d="M760 245v14M766 245v14M772 245v14M778 245v14M784 245v14" />
          <path d="M352 1080v14M358 1080v14M364 1080v14M370 1080v14M376 1080v14" />
          <path d="M150 380l8 -14l8 14zM960 380l8 -14l8 14zM150 900l8 -14l8 14zM960 900l8 -14l8 14z" />
          <path d={`M205 ${C.y}l-9 -9M205 ${C.y}l-9 9`} />
        </g>
        <g className="hud-blink" fill="#2a2a2a">
          <rect x={C.x - 14} y={100} width={6} height={6} />
          <rect x={C.x + 8} y={100} width={6} height={6} />
          <rect x={C.x - 14} y={118} width={6} height={6} />
          <rect x={C.x + 8} y={118} width={6} height={6} />
        </g>
        <text x={C.x - 22} y={86} className={text}>
          CLT
        </text>
      </g>
    </svg>
  );
}

/**
 * The two callouts in front of the heart, each pinned to a point on it: the
 * point (in the heart's model units) the render loop projects every frame to
 * place the callout's dot and the far end of its leader line, so they ride
 * the heart as it beats, tilts and floats up and down. The frames float with
 * it too (the loop shifts them by `[data-callout-box]`).
 */
export const CALLOUTS = [
  {
    /** On the right auricle, front left. */
    anchor: [-0.5, -0.2, 0.65],
    /** Where the leader line leaves its frame, on the plate's 1125×1400 frame. */
    from: [200, 560],
  },
  {
    /** On the left ventricle, low on the right. */
    anchor: [0.55, -1.05, 0.6],
    from: [905, 930],
  },
] as const;

/**
 * The callouts' markup. The lines draw in, then the frames, then the
 * readings, which race; the dots pulse with the beat.
 */
export function HeartCallouts() {
  const [v, setV] = useState({ ra: 72, ef: 62 });
  useEffect(() => {
    const id = window.setInterval(() => {
      setV({
        ra: 68 + Math.random() * 8,
        ef: 58 + Math.random() * 7,
      });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  const ink = {
    stroke: "#a3a3a3",
    strokeWidth: 1,
    fill: "none",
    vectorEffect: "non-scaling-stroke",
  } as const;
  const text = "fill-[#1c1c1c] font-mono text-[26px] tracking-[0.08em] tabular-nums";
  const label = "fill-[#8a8a8a] font-mono text-[18px] tracking-[0.14em]";
  const [a, b] = CALLOUTS;

  return (
    <svg
      viewBox="0 0 1125 1400"
      className="callouts pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      {/* left: the right atrium */}
      <g className="callout" data-callout="0">
        <line
          x1={a.from[0]}
          y1={a.from[1]}
          x2={268}
          y2={676}
          {...ink}
          className="callout-lead"
          data-callout-lead
        />
        <circle
          cx={268}
          cy={676}
          r={5}
          fill="#ff6a1a"
          className="callout-dot"
          data-callout-dot
        />
        <g data-callout-box>
          <rect
            x={-20}
            y={500}
            width={220}
            height={60}
            {...ink}
            className="callout-box"
          />
          <path
            d="M-20 500h14M-20 500v14"
            {...ink}
            strokeWidth={3}
            vectorEffect="none"
          />
          <text x={-6} y={493} className={label}>
            R · ATRIUM
          </text>
          <text x={-6} y={540} className={`${text} callout-text`}>
            VOL {v.ra.toFixed(1)} ml
          </text>
        </g>
      </g>
      {/* right, low: the left ventricle */}
      <g className="callout callout-late" data-callout="1">
        <line
          x1={b.from[0]}
          y1={b.from[1]}
          x2={720}
          y2={840}
          {...ink}
          className="callout-lead"
          data-callout-lead
        />
        <circle
          cx={720}
          cy={840}
          r={5}
          fill="#ff6a1a"
          className="callout-dot"
          data-callout-dot
        />
        <g data-callout-box>
          <rect
            x={905}
            y={900}
            width={250}
            height={60}
            {...ink}
            className="callout-box"
          />
          <path
            d="M1155 900h-14M1155 900v14"
            {...ink}
            strokeWidth={3}
            vectorEffect="none"
          />
          <text x={919} y={893} className={label}>
            L · VENTRICLE
          </text>
          <text x={919} y={940} className={`${text} callout-text`}>
            EF {v.ef.toFixed(2)}%
          </text>
        </g>
      </g>
    </svg>
  );
}
