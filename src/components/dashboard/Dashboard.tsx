"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { markIntroSeen } from "@/components/introSeen";
import { NO_TRACK_KEY } from "@/components/Tracker";
import type { DashboardData, HeatLayer, Kpis } from "@/lib/analytics/aggregate";
import { DEAD, RAGE } from "@/lib/analytics/types";
import {
  BarList,
  DailyColumns,
  fmtDuration,
  Funnel,
  Insights,
  pct,
  ReachLine,
  Status,
  vitalLevel,
  WeekGrid,
} from "./charts";
import { Replay } from "./Replay";
import { drawDot, drawHeat, Stage, type View } from "./Stage";

/**
 * /dashboard: who came to the portfolio, from where, on what, what they
 * looked at and did, where they got stuck, and how many got in touch — laid
 * out the way a UX research readout runs, one tab per question.
 */

const SECTIONS = [
  ["overview", "Overview"],
  ["attention", "Attention"],
  ["journeys", "Journeys"],
  ["friction", "Friction"],
  ["audience", "Audience"],
  ["visits", "Visits"],
] as const;
type Section = (typeof SECTIONS)[number][0];

const one = (v: number) => v.toFixed(1);

function Delta({
  now,
  before,
  invert,
  format = String,
}: {
  now: number;
  before: number;
  invert?: boolean;
  format?: (v: number) => string;
}) {
  if (!before) return <span className="delta">No earlier data</span>;
  const change = (now - before) / before;
  const good = invert ? change < 0 : change > 0;
  const flat = Math.abs(change) < 0.005;
  const arrow = flat ? "→" : change > 0 ? "↑" : "↓";
  return (
    <span className={`delta ${flat ? "" : good ? "up" : "down"}`}>
      {arrow} {pct(Math.abs(change))} vs {format(before)} before
    </span>
  );
}

type Tile = { label: string; key: keyof Kpis; format: (v: number) => string; invert?: boolean; hint: string };

const TILES: Tile[] = [
  { label: "Visits", key: "visits", format: String, hint: "Sessions; a new one after 30 min away" },
  { label: "Visitors", key: "visitors", format: String, hint: "Unique browsers" },
  { label: "Engaged visits", key: "engagedRate", format: pct, hint: "10s+ active or 2+ pages" },
  { label: "Avg time on site", key: "avgActive", format: fmtDuration, hint: "Active time: tab in use" },
  { label: "Reached out", key: "contactRate", format: pct, hint: "Book a call, email or social" },
  { label: "Return rate", key: "returnRate", format: pct, hint: "Visitors who came back" },
  { label: "Bounce rate", key: "bounceRate", format: pct, invert: true, hint: "One page, under 10s" },
  { label: "Pages per visit", key: "pagesPerVisit", format: one, hint: "Page views ÷ visits" },
  { label: "Avg scroll depth", key: "avgDepth", format: pct, hint: "Furthest point, per page view" },
  { label: "Read to the end", key: "completionRate", format: pct, hint: "Page views reaching 90%" },
  {
    label: "Time to first action",
    key: "medianFirstInput",
    format: fmtDuration,
    invert: true,
    hint: "Median: open → first click, key or scroll",
  },
  { label: "Frustrated visits", key: "frustratedRate", format: pct, invert: true, hint: "Rage, dead click, U-turn or error" },
];

function KpiGrid({ kpis, prev }: { kpis: Kpis; prev: Kpis }) {
  return (
    <div className="kpis">
      {TILES.map((t) => (
        <div className="card kpi" key={t.key}>
          <div className="label">{t.label}</div>
          <div className="value">{t.format(kpis[t.key])}</div>
          <Delta now={kpis[t.key]} before={prev[t.key]} invert={t.invert} format={t.format} />
          <div className="hint">{t.hint}</div>
        </div>
      ))}
    </div>
  );
}

function Card({
  title,
  sub,
  span,
  children,
  aside,
}: {
  title: string;
  sub?: string;
  span: 4 | 6 | 8 | 12;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className={`card span-${span}`}>
      <div className="card-row">
        <div>
          <h2>{title}</h2>
          {sub ? <p className="sub">{sub}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Table({ head, rows, empty = "No data yet" }: { head: [string, boolean?][]; rows: React.ReactNode[][]; empty?: string }) {
  if (!rows.length) return <div className="empty">{empty}</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {head.map(([h, num], i) => (
              <th key={i} className={num ? "num" : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((c, i) => (
                <td key={i} className={head[i]?.[1] ? "num" : undefined}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

// Magenta for a plain click: it stands off the page, the blue gaze and the
// orange cursor heat, and from the red and amber of rage and dead clicks.
const CLICK_COLORS = { normal: "#ff2d95", rage: "#d03b3b", dead: "#fab219" };

function AttentionTab({ data }: { data: DashboardData }) {
  const [path, setPath] = useState(data.attention[0]?.path ?? "/");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [layer, setLayer] = useState<"gaze" | "pointer" | "none">("gaze");
  const [showClicks, setShowClicks] = useState(true);
  const attention = data.attention.find((a) => a.path === path);
  const heat = data.heat.find((h) => h.path === path);
  const aois = data.aois.find((a) => a.path === path)?.items ?? [];
  const l: HeatLayer | undefined = heat?.[device];

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, view: View) => {
      if (!l) return;
      if (layer === "gaze") drawHeat(ctx, view, l.gaze, "gaze", 40);
      if (layer === "pointer") drawHeat(ctx, view, l.moves, "pointer");
      if (showClicks) {
        for (const [x, y, , flags] of l.clicks) {
          if (y < view.scrollY || y > view.scrollY + view.height) continue;
          const color = flags & RAGE ? CLICK_COLORS.rage : flags & DEAD ? CLICK_COLORS.dead : CLICK_COLORS.normal;
          drawDot(ctx, x * view.width * view.scale, (y - view.scrollY) * view.scale, 5, color);
        }
      }
    },
    [l, layer, showClicks],
  );

  if (!attention) {
    return (
      <div className="dash-grid">
        <Card title="Attention" span={12}>
          <div className="empty">No page views yet</div>
        </Card>
      </div>
    );
  }

  const topClicks = Object.entries(
    (l?.clicks ?? []).reduce<Record<string, number>>((acc, [, , label]) => {
      if (label) acc[label] = (acc[label] ?? 0) + 1;
      return acc;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, count]) => ({ label, count }));

  return (
    <div className="dash-grid">
      <Card
        title="Attention map"
        sub={`The live page with where eyes most likely rested (estimated gaze, blue) or where the pointer went (orange). The strip at left is time on screen for each part of the page. Scroll the preview with the wheel. ${l?.views ?? 0} ${device} views at ~${l?.width}×${l?.height}.`}
        span={8}
        aside={
          <div className="stage-tools">
            <select className="select" value={path} onChange={(e) => setPath(e.target.value)} aria-label="Page">
              {data.attention.map((a) => (
                <option key={a.path} value={a.path}>
                  {a.path} ({a.views})
                </option>
              ))}
            </select>
            <Seg label="Device" value={device} onChange={setDevice} options={[["desktop", "Desktop"], ["mobile", "Phone"]]} />
          </div>
        }
      >
        <div className="stage-tools" style={{ marginTop: 4 }}>
          <Seg
            label="Layer"
            value={layer}
            onChange={setLayer}
            options={[["gaze", "Gaze (est.)"], ["pointer", "Cursor"], ["none", "None"]]}
          />
          <label className="pill">
            <input type="checkbox" checked={showClicks} onChange={(e) => setShowClicks(e.target.checked)} /> Clicks
          </label>
        </div>
        <Stage path={path} width={l?.width ?? 1440} height={l?.height ?? 900} draw={draw} dwell={attention.dwell} />
        <div className="layer-legend">
          {layer === "gaze" ? (
            <span>
              <i className="ramp" style={{ borderRadius: 4, boxShadow: "none", background: "linear-gradient(90deg, #cde2fb, #2a78d6, #0d366b)" }} />
              Gaze: less → more
            </span>
          ) : layer === "pointer" ? (
            <span>
              <i className="ramp" style={{ borderRadius: 4, boxShadow: "none", background: "linear-gradient(90deg, #fcba87, #eb6834, #802606)" }} />
              Cursor: less → more
            </span>
          ) : null}
          {showClicks ? (
            <>
              <span>
                <i style={{ background: CLICK_COLORS.normal }} /> Click
              </span>
              <span>
                <i style={{ background: CLICK_COLORS.rage }} /> Rage click
              </span>
              <span>
                <i style={{ background: CLICK_COLORS.dead }} /> Dead click
              </span>
            </>
          ) : null}
        </div>
      </Card>

      <section className="span-4" style={{ display: "grid", gap: 16, alignContent: "start" }}>
        <Card title="Scroll reach" sub={`Share of views of ${path} that got this far down`} span={12}>
          <ReachLine reach={attention.reach} dwell={attention.dwell} />
        </Card>
        <Card title="How gaze is estimated" span={12}>
          <ul className="definitions">
            <li>
              No camera. Twice a second, while the window is still, the eyes are placed on the moving pointer (eyes and
              mouse travel together most of the time), on a finger that just touched, or else on the reading focus of the
              window: just above the middle, on the content there, toward the start of the line.
            </li>
            <li>Fast scrolling counts as skimming: no fixation is recorded.</li>
            <li>
              {pct(l?.pointerShare ?? 0)} of these {device} samples followed the pointer; the rest were predicted.
            </li>
            <li>Read it as where attention most likely went — strong for comparing parts of a page, not exact to the pixel.</li>
          </ul>
        </Card>
      </section>

      <Card
        title="Areas of interest"
        sub={`What the gaze landed on, on ${path}. Seen by: share of views that looked at it. Time to first look: how long before they did — lower means it's found sooner.`}
        span={8}
      >
        <Table
          head={[["Element"], ["Seen by", true], ["Avg dwell", true], ["Time to first look", true], ["Clicks", true]]}
          rows={aois.map((a) => [a.label, pct(a.seenBy), `${a.dwell.toFixed(1)}s`, `${a.ttff.toFixed(1)}s`, a.clicks])}
          empty="No gaze data for this page yet"
        />
      </Card>
      <Card title="Most clicked" sub={`On ${path}, ${device}`} span={4}>
        <BarList items={topClicks} />
      </Card>
    </div>
  );
}

function OverviewTab({ data }: { data: DashboardData }) {
  return (
    <>
      <KpiGrid kpis={data.kpis} prev={data.prev} />
      <div className="dash-grid">
        <Card title="Findings" sub="Worked out from this range — the most pressing first" span={12}>
          <Insights items={data.insights} />
        </Card>
        <Card
          title="Funnel to getting in touch"
          sub="Each step counts visits that also did every step above it"
          span={8}
        >
          <Funnel steps={data.funnel} />
        </Card>
        <Card title="Goals" sub="Share of visits that did each at least once" span={4}>
          <BarList items={data.goals.map((g) => ({ label: g.label, count: g.visits }))} total={data.kpis.visits} />
        </Card>
        <Card
          title="Visits per day"
          sub="New visitors and returning ones"
          span={8}
          aside={
            <div className="legend">
              <span>
                <i style={{ background: "var(--s1)" }} /> New
              </span>
              <span>
                <i style={{ background: "var(--s2)" }} /> Returning
              </span>
            </div>
          }
        >
          <DailyColumns days={data.daily} />
        </Card>
        <Card title="Time on site" sub="Active time per visit" span={4}>
          <BarList items={data.durations} />
        </Card>
      </div>
    </>
  );
}

function JourneysTab({ data }: { data: DashboardData }) {
  return (
    <div className="dash-grid">
      <Card title="Pages" sub="Read to end: views reaching 90%. Re-reads: scrolls back up per view. Exit rate: views that ended the visit." span={12}>
        <Table
          head={[
            ["Page"],
            ["Views", true],
            ["Avg time", true],
            ["Avg depth", true],
            ["Read to end", true],
            ["First action", true],
            ["Re-reads", true],
            ["Exit rate", true],
          ]}
          rows={data.pages.map((p) => [
            p.path,
            p.views,
            fmtDuration(p.avgActive),
            pct(p.avgDepth),
            pct(p.completion),
            p.medianFirstInput ? fmtDuration(p.medianFirstInput) : "—",
            one(p.scrollBacks),
            pct(p.exitRate),
          ])}
        />
      </Card>
      <Card title="Landing pages" sub="Where visits start, and how those visits go" span={6}>
        <Table
          head={[["Page"], ["Visits", true], ["Bounce", true], ["Avg time", true], ["Reached out", true]]}
          rows={data.entries.map((e) => [e.path, e.visits, pct(e.bounceRate), fmtDuration(e.avgActive), pct(e.contactRate)])}
        />
      </Card>
      <Card title="Paths between pages" sub="The most common next step from each page" span={6}>
        <Table
          head={[["From"], ["To"], ["Visits", true]]}
          rows={data.flows.map((f) => [f.from, f.to === "(exit)" ? <span className="muted">left the site</span> : f.to, f.count])}
        />
      </Card>
      <Card title="Exit depth" sub="How far down the last page they were when they left" span={6}>
        <BarList items={data.exitDepth} />
      </Card>
      <Card title="Last heading in view" sub="On the page they left from" span={6}>
        <BarList items={data.exitHeadings} />
      </Card>
    </div>
  );
}

function FrictionTab({ data }: { data: DashboardData }) {
  const f = data.friction;
  const tiles = [
    ["Rage clicks", f.rageBursts, "Bursts of 3+ clicks on one spot"],
    ["Dead clicks", f.deadClicks, "Clicks on text or pictures that do nothing"],
    ["U-turns", f.uturns, "Pages left within 5s for another"],
    ["Visits with errors", f.errorVisits, "A script error on any page"],
  ] as const;
  return (
    <>
      <div className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        {tiles.map(([label, value, hint]) => (
          <div className="card kpi" key={label}>
            <div className="label">{label}</div>
            <div className="value">{value}</div>
            <div className="hint">{hint}</div>
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <Card title="Problem elements" sub="Where rage and dead clicks happen — see them on the Attention map" span={8}>
          <Table
            head={[["Element"], ["Page"], ["Rage", true], ["Dead", true]]}
            rows={f.elements.map((e) => [e.label, e.path, e.rage, e.dead])}
            empty="No rage or dead clicks"
          />
        </Card>
        <Card title="Script errors" sub="Most common messages" span={4}>
          <BarList items={f.errors} />
        </Card>
        <Card
          title="Speed (Core Web Vitals)"
          sub="75th percentile per page. LCP: main content shows · INP: slowest response to a click · CLS: layout jumping · TTFB: server reply. LCP and TTFB are measured on landing pages only."
          span={12}
        >
          <Table
            head={[["Page"], ["Views", true], ["LCP", true], ["INP", true], ["CLS", true], ["TTFB", true]]}
            rows={data.vitals.map((v) => {
              const show = (metric: "lcp" | "inp" | "cls" | "ttfb", value: number | undefined, text: string) => {
                const level = vitalLevel(metric, value);
                return level ? <Status level={level} text={text} /> : <span className="muted">—</span>;
              };
              return [
                v.path,
                v.n,
                show("lcp", v.lcp, v.lcp !== undefined ? `${(v.lcp / 1000).toFixed(2)}s` : ""),
                show("inp", v.inp, v.inp !== undefined ? `${Math.round(v.inp)}ms` : ""),
                show("cls", v.cls, v.cls !== undefined ? v.cls.toFixed(3) : ""),
                show("ttfb", v.ttfb, v.ttfb !== undefined ? `${Math.round(v.ttfb)}ms` : ""),
              ];
            })}
          />
        </Card>
      </div>
    </>
  );
}

function AudienceTab({ data, tz }: { data: DashboardData; tz: string }) {
  return (
    <div className="dash-grid">
      <Card title="When they come" sub={`Visits by weekday and hour, ${tz} time`} span={8}>
        <WeekGrid week={data.week} />
      </Card>
      <Card title="Referring sites" span={4}>
        <BarList items={data.referrers} />
      </Card>
      <Card title="Countries" span={4}>
        <BarList items={data.countries} />
      </Card>
      <Card title="Cities" sub="~ means guessed from the visitor’s time zone" span={4}>
        <BarList items={data.cities} />
      </Card>
      <Card title="Campaigns" sub="From utm_source / medium / campaign links" span={4}>
        <BarList items={data.campaigns} />
      </Card>
      <Card title="Devices" span={4}>
        <BarList items={data.devices} />
      </Card>
      <Card title="Browsers" span={4}>
        <BarList items={data.browsers} />
      </Card>
      <Card title="Operating systems" span={4}>
        <BarList items={data.os} />
      </Card>
      <Card title="Window width" sub="px, first page of the visit" span={6}>
        <BarList items={data.screens} />
      </Card>
      <Card title="Languages" sub="The browser’s language" span={6}>
        <BarList items={data.languages} />
      </Card>
    </div>
  );
}

const GOAL_SHORT: Record<string, string> = {
  "case-study": "case study",
  "case-study-read": "read",
  booking: "booked",
  email: "email",
  social: "social",
  resume: "resume",
};

function VisitsTab({ data, replay, setReplay }: { data: DashboardData; replay: string | null; setReplay: (sid: string | null) => void }) {
  return (
    <div className="dash-grid">
      {replay ? <Replay sid={replay} onClose={() => setReplay(null)} /> : null}
      <Card title="Recent visits" sub="Newest first. Replay plays back scrolling, pointer, clicks and estimated gaze." span={12}>
        <Table
          head={[["When"], ["Location"], ["Device"], ["From"], ["Time", true], ["Pages"], ["Did"], ["Friction"], ["Left at"], [""]]}
          empty="No visits yet. Open the site in another browser to see one arrive."
          rows={data.recent.map((v) => [
            <>
              {new Date(v.start).toLocaleString("en", {
                timeZone: data.timeZone,
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              <span className="pill">{v.n > 1 ? `visit #${v.n}` : "new"}</span>
            </>,
            `${v.flag} ${v.location}`,
            <>
              {v.device} <span className="muted">· {v.browser} · {v.os}</span>
            </>,
            v.ref || <span className="muted">Direct</span>,
            fmtDuration(v.active),
            <span title={v.pages.map((p) => p.path).join(" → ")}>
              {v.pages.length}{" "}
              <span className="muted">
                {v.pages.map((p) => p.path).slice(0, 3).join(" → ")}
                {v.pages.length > 3 ? " …" : ""}
              </span>
            </span>,
            v.goals.length ? v.goals.map((g) => GOAL_SHORT[g] ?? g).join(", ") : <span className="muted">—</span>,
            v.flags.length ? <Status level="warning" text={v.flags.join(", ")} /> : <span className="muted">—</span>,
            v.exit,
            <button className="btn" onClick={() => setReplay(v.sid)}>
              Replay
            </button>,
          ])}
        />
      </Card>
      <Card title="Definitions" span={12}>
        <ul className="definitions">
          <li>Visit: activity with no gap over 30 minutes. Visitor: one browser (kept in its local storage).</li>
          <li>Active time: the tab is visible and the visitor has used it in the last 2 minutes.</li>
          <li>Engaged: 10s+ active or 2+ pages. Bounce: one page, under 10s.</li>
          <li>Rage click: 3+ clicks within 0.8s and 40px. Dead click: a click on text or a picture that isn’t a control.</li>
          <li>U-turn: a page left for another one within 5s. Case study read: 75% of the page or 60s on it.</li>
          <li>Your own browser is left out once it has opened this dashboard. Visitor IPs are never stored.</li>
        </ul>
      </Card>
    </div>
  );
}

export function Dashboard({ data, ranges }: { data: DashboardData; ranges: number[] }) {
  const [section, setSection] = useState<Section>("overview");
  const [replay, setReplay] = useState<string | null>(null);

  // This browser is the owner's: keep it out of the numbers (the guide page
  // can count it again), and let the previews skip the intro. The open tab
  // survives a reload via the hash.
  useEffect(() => {
    markIntroSeen();
    try {
      localStorage.setItem(NO_TRACK_KEY, "1");
    } catch {}
    const hash = location.hash.slice(1);
    if (SECTIONS.some(([key]) => key === hash)) setSection(hash as Section);
  }, []);

  const open = (key: Section) => {
    setSection(key);
    history.replaceState(null, "", `${location.pathname}${location.search}#${key}`);
  };

  // Filters live in the URL so a view can be shared with the team.
  const href = (change: Partial<{ days: number; device: string; visitor: string }>) => {
    const q = new URLSearchParams({
      days: String(change.days ?? data.days),
      device: change.device ?? data.filters.device,
      visitor: change.visitor ?? data.filters.visitor,
    });
    return `?${q}#${section}`;
  };
  const exportHref = (format: string) =>
    `/dashboard/export?days=${data.days}&device=${data.filters.device}&visitor=${data.filters.visitor}&format=${format}`;

  const tz = data.timeZone.split("/").pop()?.replace(/_/g, " ") ?? data.timeZone;
  const rangeText = useMemo(
    () =>
      `${new Date(data.from).toLocaleDateString("en", { month: "short", day: "numeric" })} – ${new Date(data.to).toLocaleDateString("en", { month: "short", day: "numeric" })}`,
    [data.from, data.to],
  );
  const segmented = data.filters.device !== "all" || data.filters.visitor !== "all";

  return (
    <main className="dash">
      <div className="dash-inner">
        <header className="dash-head">
          <div>
            <h1>Portfolio visits</h1>
            <p>
              {rangeText} · times in {tz} · compared with the {data.days} days before
              {segmented ? ` · showing ${data.filters.device === "all" ? "all devices" : data.filters.device}, ${data.filters.visitor === "all" ? "all visitors" : `${data.filters.visitor} visitors`}` : ""}
            </p>
          </div>
          <div className="dash-head-actions">
            <a className="btn" href="/dashboard/guide">
              Hướng dẫn
            </a>
            <nav className="dash-tabs" aria-label="Range">
              {ranges.map((d) => (
                <a key={d} href={href({ days: d })} aria-current={d === data.days ? "page" : undefined}>
                  {d} days
                </a>
              ))}
            </nav>
          </div>
        </header>

        <div className="dash-bar">
          <div className="dash-sections" role="tablist" aria-label="Sections">
            {SECTIONS.map(([key, label]) => (
              <button key={key} role="tab" aria-selected={section === key} onClick={() => open(key)}>
                {label}
              </button>
            ))}
          </div>
          <div className="dash-filters">
            <select
              className="select"
              aria-label="Device"
              value={data.filters.device}
              onChange={(e) => (location.href = href({ device: e.target.value }))}
            >
              <option value="all">All devices</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Phone</option>
              <option value="tablet">Tablet</option>
            </select>
            <select
              className="select"
              aria-label="Visitors"
              value={data.filters.visitor}
              onChange={(e) => (location.href = href({ visitor: e.target.value }))}
            >
              <option value="all">All visitors</option>
              <option value="new">New visitors</option>
              <option value="returning">Returning visitors</option>
            </select>
            <a className="btn" href={exportHref("csv")}>
              Export CSV
            </a>
            <a className="btn" href={exportHref("json")}>
              JSON
            </a>
          </div>
        </div>

        {section === "overview" ? <OverviewTab data={data} /> : null}
        {section === "attention" ? <AttentionTab data={data} /> : null}
        {section === "journeys" ? <JourneysTab data={data} /> : null}
        {section === "friction" ? <FrictionTab data={data} /> : null}
        {section === "audience" ? <AudienceTab data={data} tz={tz} /> : null}
        {section === "visits" ? <VisitsTab data={data} replay={replay} setReplay={setReplay} /> : null}
      </div>
    </main>
  );
}
