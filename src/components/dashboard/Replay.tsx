"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEAD, GAZE_POINTER, RAGE, type PageView, type Session } from "@/lib/analytics/types";
import { fmtDuration } from "./charts";
import { drawDot, Stage, type View } from "./Stage";
import { Term } from "./Term";

const DEVICES: Record<string, string> = { desktop: "máy tính", mobile: "điện thoại", tablet: "máy tính bảng" };

/**
 * One visit played back: the page in a frame at the visitor's window size,
 * scrolled the way they scrolled it, with their pointer and clicks on top and
 * a blue ring where their eyes most likely were (the gaze estimate). Rage
 * clicks ripple red, dead clicks amber. Long still stretches are skipped.
 */

const SKIP_GAP_MS = 2500;
const TRAIL_MS = 1200;
const RIPPLE_MS = 700;
/** A gaze sample stands until the next, or this long. */
const GAZE_HOLD_MS = 1000;

function rippleColor(flags: number, alpha: number) {
  if (flags & RAGE) return `rgba(208,59,59,${alpha})`;
  if (flags & DEAD) return `rgba(250,178,25,${alpha})`;
  return `rgba(235,104,52,${alpha})`;
}

/** Index of the last sample at or before `t` (samples sorted by time). */
function lastAt<T>(list: T[], t: number, time: (item: T) => number) {
  let lo = 0;
  let hi = list.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (time(list[mid]) <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** Where the window was scrolled to at `time`. */
function scrollAt(page: PageView, time: number) {
  const i = lastAt(page.scrolls, time, (s) => s[0]);
  return i >= 0 ? page.scrolls[i][1] : 0;
}

function PagePlayer({ page }: { page: PageView }) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const events = useMemo(
    () =>
      [
        ...page.moves.map((m) => m[2]),
        ...page.clicks.map((c) => c[2]),
        ...page.scrolls.map((s) => s[0]),
        ...(page.gaze ?? []).map((g) => g[2]),
      ].sort(
        (a, b) => a - b,
      ),
    [page],
  );
  const duration = Math.max(1000, (events[events.length - 1] ?? 0) + 1000);
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    setT(0);
    setPlaying(false);
  }, [page]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      let next = tRef.current + (now - last) * speed;
      last = now;
      const upcoming = events.find((e) => e > tRef.current);
      if (upcoming !== undefined && upcoming - next > SKIP_GAP_MS) next = upcoming - 400;
      if (next >= duration) {
        setT(duration);
        setPlaying(false);
        return;
      }
      setT(next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, events, duration]);

  const scrollY = scrollAt(page, t);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, view: View) => {
      const { scale, width } = view;
      const sy = scrollAt(page, t);
      const toScreen = (x: number, y: number): [number, number] => [x * width * scale, (y - sy) * scale];

      // Where the eyes most likely were.
      const gaze = page.gaze ?? [];
      const g = gaze[lastAt(gaze, t, (s) => s[2])];
      if (g && t - g[2] < GAZE_HOLD_MS) {
        const [gx, gy] = toScreen(g[0], g[1]);
        ctx.beginPath();
        ctx.arc(gx, gy, 34 * scale + 6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(42,120,214,0.16)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = g[3] === GAZE_POINTER ? "rgba(42,120,214,0.9)" : "rgba(42,120,214,0.5)";
        ctx.setLineDash(g[3] === GAZE_POINTER ? [] : [4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // The pointer's recent path, fading out behind it.
      const from = lastAt(page.moves, t - TRAIL_MS, (m) => m[2]) + 1;
      const to = lastAt(page.moves, t, (m) => m[2]);
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = Math.max(from, 1); i <= to; i++) {
        const [x0, y0] = toScreen(page.moves[i - 1][0], page.moves[i - 1][1]);
        const [x1, y1] = toScreen(page.moves[i][0], page.moves[i][1]);
        const age = (t - page.moves[i][2]) / TRAIL_MS;
        ctx.strokeStyle = `rgba(235,104,52,${0.7 * (1 - age)})`;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      for (const [x, y, at, , flags] of page.clicks) {
        const age = t - at;
        if (age < 0 || age > RIPPLE_MS) continue;
        const [cx, cy] = toScreen(x, y);
        const f = age / RIPPLE_MS;
        ctx.strokeStyle = rippleColor(flags ?? 0, 1 - f);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 6 + f * 22, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (to >= 0) {
        // Ease between samples that are close in time.
        const a = page.moves[to];
        const b = page.moves[to + 1];
        let [x, y] = [a[0], a[1]];
        if (b && b[2] - a[2] < 800) {
          const f = (t - a[2]) / (b[2] - a[2]);
          x = a[0] + (b[0] - a[0]) * f;
          y = a[1] + (b[1] - a[1]) * f;
        }
        const [cx, cy] = toScreen(x, y);
        drawDot(ctx, cx, cy, 6, "#eb6834");
      }
    },
    [page, t],
  );

  const lastClick = page.clicks.filter((c) => c[2] <= t).pop();

  return (
    <div>
      <div className="stage-tools" style={{ marginTop: 12 }}>
        <button className="btn primary" onClick={() => (t >= duration ? (setT(0), setPlaying(true)) : setPlaying(!playing))}>
          {playing ? "Tạm dừng" : t >= duration ? "Phát lại từ đầu" : "Phát"}
        </button>
        {[1, 2, 4].map((s) => (
          <button key={s} className="btn" aria-pressed={speed === s} onClick={() => setSpeed(s)} style={speed === s ? { background: "var(--ring)" } : undefined}>
            {s}×
          </button>
        ))}
        <span style={{ color: "var(--ink-2)", fontVariantNumeric: "tabular-nums" }}>
          {fmtDuration(t)} / {fmtDuration(duration)}
        </span>
        <span style={{ color: "var(--muted)" }}>
          {page.vw}×{page.vh} · {page.clicks.length} click · vòng xanh = ánh mắt ước lượng (viền liền: theo con
          trỏ, viền đứt: dự đoán theo vị trí đọc)
          {lastClick?.[3] ? ` · click gần nhất: ${lastClick[3]}` : ""}
        </span>
      </div>
      <input
        className="progress"
        type="range"
        min={0}
        max={duration}
        value={t}
        onChange={(e) => {
          setPlaying(false);
          setT(Number(e.target.value));
        }}
        aria-label="Vị trí phát lại"
      />
      <Stage path={page.path} width={page.vw || 1440} height={page.vh || 900} draw={draw} scrollTop={scrollY} />
    </div>
  );
}

export function Replay({ sid, onClose }: { sid: string; onClose: () => void }) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  const [pageId, setPageId] = useState("");

  useEffect(() => {
    setSession(null);
    setError("");
    fetch(`/dashboard/visit?sid=${encodeURIComponent(sid)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((s: Session) => {
        s.pages.sort((a, b) => a.t0 - b.t0);
        setSession(s);
        setPageId(s.pages[0]?.id ?? "");
      })
      .catch((e) => setError(`Không tải được lượt truy cập này (${e.message}).`));
  }, [sid]);

  const page = session?.pages.find((p) => p.id === pageId);

  return (
    <section className="card span-12" id="replay">
      <div className="card-row">
        <div>
          <h2>
            <Term k="replay" />
          </h2>
          <p className="sub">
            {session
              ? `${new Date(session.start).toLocaleString("vi-VN")} · ${DEVICES[session.device] ?? session.device} · ${session.browser} trên ${session.os} · lần ${session.n}`
              : error || "Đang tải…"}
          </p>
        </div>
        <div className="stage-tools">
          {session && session.pages.length > 1 ? (
            <select className="select" value={pageId} onChange={(e) => setPageId(e.target.value)} aria-label="Trang">
              {session.pages.map((p, i) => (
                <option key={p.id} value={p.id}>
                  {i + 1}. {p.path} — {fmtDuration(p.active)}
                </option>
              ))}
            </select>
          ) : null}
          <button className="btn" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
      {page ? <PagePlayer page={page} /> : null}
    </section>
  );
}
