"use client";

import { useState, type ReactNode } from "react";
import type { Count } from "@/lib/analytics/aggregate";

/** The small hand-drawn charts /dashboard is built from. */

export function fmtDuration(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

export const pct = (v: number) => `${Math.round(v * 100)}%`;

const compact = new Intl.NumberFormat("vi", { notation: "compact" });

/** A clean axis maximum: 1, 2, 5 × 10ⁿ at or above `v`. */
function niceMax(v: number) {
  if (v <= 0) return 1;
  const mag = 10 ** Math.floor(Math.log10(v));
  for (const step of [1, 2, 5, 10]) if (step * mag >= v) return step * mag;
  return 10 * mag;
}

type TipState = { x: number; y: number; body: ReactNode } | null;

export function useTip() {
  const [tip, setTip] = useState<TipState>(null);
  const show = (event: { clientX: number; clientY: number }, body: ReactNode) =>
    setTip({ x: event.clientX, y: event.clientY, body });
  const hide = () => setTip(null);
  const node = tip ? (
    <div className="tip" style={{ left: tip.x, top: tip.y }} role="status">
      {tip.body}
    </div>
  ) : null;
  return { show, hide, node };
}

export function TipRow({ label, value, swatch }: { label: string; value: ReactNode; swatch?: string }) {
  return (
    <div className="row">
      <span>
        {swatch ? (
          <i
            style={{
              display: "inline-block",
              width: 8,
              height: 8,
              borderRadius: 2,
              background: swatch,
              marginRight: 6,
            }}
          />
        ) : null}
        {label}
      </span>
      <b>{value}</b>
    </div>
  );
}

/** Horizontal bars, label above, value at the end. `keepOrder` for buckets. */
export function BarList({
  items,
  format = (n: number) => String(n),
  total,
}: {
  items: Count[];
  format?: (n: number) => string;
  total?: number;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  const all = total ?? items.reduce((a, b) => a + b.count, 0);
  if (!items.length || all === 0) return <div className="empty">Chưa có lượt truy cập</div>;
  return (
    <div className="bars">
      {items.map((item) => (
        <div className="bar-row" key={item.label} title={`${item.label}: ${format(item.count)}`}>
          <span className="name">
            {item.hint ? `${item.hint} ` : ""}
            {item.label}
          </span>
          <span className="num">
            {format(item.count)}
            <span style={{ color: "var(--muted)", marginLeft: 8 }}>
              {all ? pct(item.count / all) : ""}
            </span>
          </span>
          <div className="track">
            <div className="fill" style={{ width: `${(item.count / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** A column with only its data end rounded. */
function colPath(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0) return "";
  const rr = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

const dayLabel = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });

/** Visits per day, new below returning. */
export function DailyColumns({ days }: { days: { date: string; fresh: number; returning: number }[] }) {
  const tip = useTip();
  const W = 720;
  const H = 210;
  const pad = { l: 30, r: 4, t: 8, b: 22 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const max = niceMax(Math.max(...days.map((d) => d.fresh + d.returning), 1));
  const slot = plotW / Math.max(days.length, 1);
  const bw = Math.min(24, Math.max(2, slot - 2));
  const y = (v: number) => pad.t + plotH - (v / max) * plotH;
  // Visits are whole: no half-way tick when it would fall between two.
  const ticks = max % 2 === 0 ? [0, max / 2, max] : [0, max];
  const labelAt = new Set([0, Math.floor((days.length - 1) / 2), days.length - 1]);

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} onMouseLeave={tip.hide}>
        {ticks.map((t) => (
          <g key={t}>
            <line className={t === 0 ? "baseline" : "gridline"} x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end">
              {compact.format(t)}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = pad.l + i * slot + (slot - bw) / 2;
          const freshH = (d.fresh / max) * plotH;
          const retH = (d.returning / max) * plotH;
          const base = pad.t + plotH;
          // 2px surface gap between the two segments when both exist.
          const gap = freshH > 0 && retH > 0 ? 2 : 0;
          return (
            <g key={d.date}>
              {d.returning > 0 ? (
                <>
                  <rect x={x} y={base - freshH} width={bw} height={freshH} fill="var(--s1)" />
                  <path d={colPath(x, base - freshH - retH, bw, retH - gap, 4)} fill="var(--s2)" />
                </>
              ) : (
                <path d={colPath(x, base - freshH, bw, freshH, 4)} fill="var(--s1)" />
              )}
              {labelAt.has(i) ? (
                <text x={x + bw / 2} y={H - 6} textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"}>
                  {dayLabel(d.date)}
                </text>
              ) : null}
              <rect
                x={pad.l + i * slot}
                y={pad.t}
                width={slot}
                height={plotH}
                fill="transparent"
                onMouseMove={(e) =>
                  tip.show(
                    e,
                    <>
                      <b>{dayLabel(d.date)}</b>
                      <TipRow label="Mới" value={d.fresh} swatch="var(--s1)" />
                      <TipRow label="Quay lại" value={d.returning} swatch="var(--s2)" />
                      <TipRow label="Tổng" value={d.fresh + d.returning} />
                    </>,
                  )
                }
              />
            </g>
          );
        })}
      </svg>
      {tip.node}
    </div>
  );
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

/** Visits by weekday and hour, one blue ramp. */
export function WeekGrid({ week }: { week: number[][] }) {
  const tip = useTip();
  const max = Math.max(1, ...week.flat());
  const step = (v: number) => (v === 0 ? 0 : Math.max(1, Math.ceil((v / max) * 7)));
  return (
    <div className="week" onMouseLeave={tip.hide}>
      <span />
      {Array.from({ length: 24 }, (_, h) => (
        <span key={h} style={{ textAlign: "center" }}>
          {h % 3 === 0 ? h : ""}
        </span>
      ))}
      {week.map((row, d) => (
        <div key={d} style={{ display: "contents" }}>
          <span style={{ alignSelf: "center" }}>{WEEKDAYS[d]}</span>
          {row.map((v, h) => (
            <div
              key={h}
              className="cell"
              style={{ background: `var(--seq-${step(v)})` }}
              onMouseMove={(e) =>
                tip.show(
                  e,
                  <>
                    <b>
                      {WEEKDAYS[d]} {String(h).padStart(2, "0")}:00–{String(h + 1).padStart(2, "0")}:00
                    </b>
                    <TipRow label="Lượt" value={v} />
                  </>,
                )
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** How far down the page views got: share of views reaching each depth. */
export function ReachLine({ reach, dwell }: { reach: number[]; dwell: number[] }) {
  const tip = useTip();
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const H = 180;
  const pad = { l: 34, r: 8, t: 10, b: 22 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const n = reach.length;
  const x = (i: number) => pad.l + (i / (n - 1)) * plotW;
  const y = (v: number) => pad.t + plotH - v * plotH;
  const line = reach.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");
  const area = `${line}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`;

  return (
    <div className="chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        onMouseLeave={() => {
          setHover(null);
          tip.hide();
        }}
        onMouseMove={(e) => {
          const box = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - box.left) / box.width) * W;
          const i = Math.max(0, Math.min(n - 1, Math.round(((px - pad.l) / plotW) * (n - 1))));
          setHover(i);
          tip.show(
            e,
            <>
              <b>
                {Math.round((i / n) * 100)}–{Math.round(((i + 1) / n) * 100)}% chiều dài trang
              </b>
              <TipRow label="Lượt xem cuộn tới đây" value={pct(reach[i])} />
              <TipRow label="TG trên màn hình TB" value={`${dwell[i].toFixed(1)}s`} />
            </>,
          );
        }}
      >
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line className={t === 0 ? "baseline" : "gridline"} x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end">
              {pct(t)}
            </text>
          </g>
        ))}
        <text x={pad.l} y={H - 6}>Đầu trang</text>
        <text x={W - pad.r} y={H - 6} textAnchor="end">
          Cuối trang
        </text>
        <path d={area} fill="var(--s1)" opacity={0.1} />
        <path d={line} fill="none" stroke="var(--s1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null ? (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + plotH} stroke="var(--axis)" />
            <circle cx={x(hover)} cy={y(reach[hover])} r={5} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />
          </>
        ) : null}
      </svg>
      {tip.node}
    </div>
  );
}

/** Each step as a share of where the funnel started, with the loss from the step before. */
export function Funnel({ steps }: { steps: { label: string; count: number; hint: string }[] }) {
  const start = steps[0]?.count ?? 0;
  if (!start) return <div className="empty">Chưa có lượt truy cập</div>;
  return (
    <div className="funnel">
      {steps.map((step, i) => {
        const prev = steps[i - 1]?.count;
        const lost = prev ? 1 - step.count / prev : 0;
        return (
          <div className="funnel-row" key={step.label}>
            <div className="funnel-label">
              <b>{step.label}</b>
              <span>{step.hint}</span>
            </div>
            <div className="funnel-bar">
              <div className="fill" style={{ width: `${(step.count / start) * 100}%` }} />
            </div>
            <div className="funnel-num">
              <b>{step.count}</b> <span>{pct(step.count / start)}</span>
              {i > 0 && prev ? <span className="lost">−{pct(lost)} so với bước trên</span> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const LEVELS = {
  critical: { icon: "✕", label: "Nghiêm trọng", color: "#d03b3b" },
  warning: { icon: "!", label: "Cảnh báo", color: "#fab219" },
  info: { icon: "i", label: "Ghi chú", color: "var(--muted)" },
  good: { icon: "✓", label: "Tốt", color: "#0ca30c" },
} as const;

export function Status({ level, text }: { level: keyof typeof LEVELS; text?: string }) {
  const l = LEVELS[level];
  return (
    <span className="status">
      <i style={{ background: l.color }} aria-hidden>
        {l.icon}
      </i>
      {text ?? l.label}
    </span>
  );
}

export function Insights({
  items,
}: {
  items: { level: keyof typeof LEVELS; title: string; detail: string }[];
}) {
  return (
    <ul className="insights">
      {items.map((item, i) => (
        <li key={i}>
          <Status level={item.level} />
          <div>
            <b>{item.title}</b>
            <p>{item.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Core Web Vitals bands: good / needs improvement / poor. */
export function vitalLevel(metric: "lcp" | "inp" | "cls" | "ttfb", value?: number) {
  if (value === undefined) return null;
  const [good, poor] = { lcp: [2500, 4000], inp: [200, 500], cls: [0.1, 0.25], ttfb: [800, 1800] }[metric];
  return value <= good ? "good" : value <= poor ? "warning" : "critical";
}
