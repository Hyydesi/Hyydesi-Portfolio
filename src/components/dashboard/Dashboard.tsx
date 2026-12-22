"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { markIntroSeen } from "@/components/introSeen";
import { NO_TRACK_KEY } from "@/components/Tracker";
import type { DashboardData, HeatLayer, Kpis, VisitRow, WeekFindings } from "@/lib/analytics/aggregate";
import type { Totals } from "@/lib/analytics/totals";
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
import type { GlossaryKey } from "./glossary";
import { Replay } from "./Replay";
import { drawDot, drawHeat, Stage, type View } from "./Stage";
import { label, Term } from "./Term";

/**
 * /dashboard: who came to the portfolio, from where, on what, what they
 * looked at and did, where they got stuck, and how many got in touch — laid
 * out the way a UX research readout runs, one tab per question. In
 * Vietnamese, every term explaining itself on hover (glossary.ts).
 */

const SECTIONS = [
  ["overview", "Tổng quan"],
  ["attention", "Sự chú ý"],
  ["journeys", "Hành trình"],
  ["friction", "Điểm vướng"],
  ["audience", "Người xem"],
  ["visits", "Lượt truy cập"],
] as const;
type Section = (typeof SECTIONS)[number][0];

const DEVICES: Record<string, string> = { desktop: "Máy tính", mobile: "Điện thoại", tablet: "Máy tính bảng" };

const one = (v: number) => v.toFixed(1);
/** Visits a week needs before it has findings (MIN_N in aggregate.ts). */
const MIN_VISITS = 5;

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
  if (!before) return <span className="delta">Chưa có dữ liệu kỳ trước</span>;
  const change = (now - before) / before;
  const good = invert ? change < 0 : change > 0;
  const flat = Math.abs(change) < 0.005;
  const arrow = flat ? "→" : change > 0 ? "↑" : "↓";
  return (
    <span className={`delta ${flat ? "" : good ? "up" : "down"}`}>
      {arrow} {pct(Math.abs(change))} so với {format(before)} kỳ trước
    </span>
  );
}

type Tile = { term: GlossaryKey; key: keyof Kpis; format: (v: number) => string; invert?: boolean; hint: string };

const TILES: Tile[] = [
  { term: "visits", key: "visits", format: String, hint: "Lượt mới sau 30 phút vắng mặt" },
  { term: "visitors", key: "visitors", format: String, hint: "Số trình duyệt khác nhau" },
  { term: "engaged", key: "engagedRate", format: pct, hint: "10s trở lên hoặc từ 2 trang" },
  { term: "avgActive", key: "avgActive", format: fmtDuration, hint: "Chỉ tính lúc đang dùng tab" },
  { term: "contact", key: "contactRate", format: pct, hint: "Book a call, email hoặc mạng xã hội" },
  { term: "returnRate", key: "returnRate", format: pct, hint: "Người xem đã quay lại" },
  { term: "bounce", key: "bounceRate", format: pct, invert: true, hint: "1 trang, dưới 10s" },
  { term: "pagesPerVisit", key: "pagesPerVisit", format: one, hint: "Lượt xem trang ÷ lượt truy cập" },
  { term: "avgDepth", key: "avgDepth", format: pct, hint: "Điểm sâu nhất mỗi lượt xem trang" },
  { term: "completion", key: "completionRate", format: pct, hint: "Lượt xem trang tới 90%" },
  { term: "firstInput", key: "medianFirstInput", format: fmtDuration, invert: true, hint: "Trung vị: mở trang → thao tác đầu" },
  { term: "frustrated", key: "frustratedRate", format: pct, invert: true, hint: "Rage, dead click, quay đầu hoặc lỗi" },
];

function KpiGrid({ kpis, prev }: { kpis: Kpis; prev: Kpis }) {
  return (
    <div className="kpis">
      {TILES.map((t) => (
        <div className="card kpi" key={t.key}>
          <div className="label">
            <Term k={t.term} />
          </div>
          <div className="value">{t.format(kpis[t.key])}</div>
          <Delta now={kpis[t.key]} before={prev[t.key]} invert={t.invert} format={t.format} />
          <div className="hint">{t.hint}</div>
        </div>
      ))}
    </div>
  );
}

function Card({
  term,
  sub,
  span,
  children,
  aside,
}: {
  term: GlossaryKey;
  sub?: string;
  span: 4 | 6 | 8 | 12;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className={`card span-${span}`}>
      <div className="card-row">
        <div>
          <h2>
            <Term k={term} />
          </h2>
          {sub ? <p className="sub">{sub}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** A table whose headers are glossary terms; `true` right-aligns a number column. */
function Table({
  head,
  rows,
  empty = "Chưa có dữ liệu",
}: {
  head: [GlossaryKey | "", boolean?][];
  rows: React.ReactNode[][];
  empty?: string;
}) {
  if (!rows.length) return <div className="empty">{empty}</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {head.map(([k, num], i) => (
              <th key={i} className={num ? "num" : undefined}>
                {k ? <Term k={k} /> : null}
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

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, React.ReactNode][]; onChange: (v: T) => void; label: string }) {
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
        <Card term="attentionMap" span={12}>
          <div className="empty">Chưa có lượt xem trang nào</div>
        </Card>
      </div>
    );
  }

  const topClicks = Object.entries(
    (l?.clicks ?? []).reduce<Record<string, number>>((acc, [, , name]) => {
      if (name) acc[name] = (acc[name] ?? 0) + 1;
      return acc;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ label: name, count }));

  const deviceName = device === "desktop" ? "máy tính" : "điện thoại";

  return (
    <div className="dash-grid">
      <Card
        term="attentionMap"
        sub={`Trang thật, vẽ đè nơi ánh mắt nhiều khả năng đã dừng (xanh) hoặc nơi con trỏ đi qua (cam). Dải bên trái là thời gian mỗi đoạn trang nằm trên màn hình. Lăn chuột trên khung để cuộn. ${l?.views ?? 0} lượt xem trên ${deviceName}, khung ~${l?.width}×${l?.height}.`}
        span={8}
        aside={
          <div className="stage-tools">
            <select className="select" value={path} onChange={(e) => setPath(e.target.value)} aria-label="Trang">
              {data.attention.map((a) => (
                <option key={a.path} value={a.path}>
                  {a.path} ({a.views})
                </option>
              ))}
            </select>
            <Seg label="Thiết bị" value={device} onChange={setDevice} options={[["desktop", "Máy tính"], ["mobile", "Điện thoại"]]} />
          </div>
        }
      >
        <div className="stage-tools" style={{ marginTop: 4 }}>
          <Seg
            label="Lớp hiển thị"
            value={layer}
            onChange={setLayer}
            options={[
              ["gaze", label("gaze")],
              ["pointer", label("cursor")],
              ["none", "Không"],
            ]}
          />
          <label className="pill">
            <input type="checkbox" checked={showClicks} onChange={(e) => setShowClicks(e.target.checked)} /> Click
          </label>
          <span className="bot-note">
            <Term k="attentionStrip" /> ở bên trái khung
          </span>
        </div>
        <Stage path={path} width={l?.width ?? 1440} height={l?.height ?? 900} draw={draw} dwell={attention.dwell} />
        <div className="layer-legend">
          {layer === "gaze" ? (
            <span>
              <i className="ramp" style={{ borderRadius: 4, boxShadow: "none", background: "linear-gradient(90deg, #cde2fb, #2a78d6, #0d366b)" }} />
              <Term k="gaze" />: ít → nhiều
            </span>
          ) : layer === "pointer" ? (
            <span>
              <i className="ramp" style={{ borderRadius: 4, boxShadow: "none", background: "linear-gradient(90deg, #fcba87, #eb6834, #802606)" }} />
              <Term k="cursor" />: ít → nhiều
            </span>
          ) : null}
          {showClicks ? (
            <>
              <span>
                <i style={{ background: CLICK_COLORS.normal }} /> <Term k="click" />
              </span>
              <span>
                <i style={{ background: CLICK_COLORS.rage }} /> <Term k="rage" />
              </span>
              <span>
                <i style={{ background: CLICK_COLORS.dead }} /> <Term k="dead" />
              </span>
            </>
          ) : null}
        </div>
      </Card>

      <section className="span-4" style={{ display: "grid", gap: 16, alignContent: "start" }}>
        <Card term="reach" sub={`Tỉ lệ lượt xem ${path} cuộn tới từng độ sâu`} span={12}>
          <ReachLine reach={attention.reach} dwell={attention.dwell} />
        </Card>
        <Card term="howGaze" span={12}>
          <ul className="definitions">
            <li>
              Không dùng camera. Mỗi 0,5 giây khi màn hình đứng yên, điểm nhìn được đặt theo con trỏ đang di chuyển (mắt
              và chuột đi cùng nhau phần lớn thời gian), theo ngón tay vừa chạm, hoặc theo vị trí đọc: hơi trên giữa màn
              hình, đúng vào nội dung ở đó, lệch về đầu dòng.
            </li>
            <li>Cuộn nhanh được coi là lướt: không ghi điểm nhìn.</li>
            <li>
              {pct(l?.pointerShare ?? 0)} điểm nhìn trên {deviceName} ở đây đến từ con trỏ; phần còn lại là dự đoán.
            </li>
            <li>Hãy đọc nó như nơi sự chú ý nhiều khả năng đã đến — tốt để so sánh các phần của trang, không chính xác tới từng pixel.</li>
          </ul>
        </Card>
      </section>

      <Card
        term="aoi"
        sub={`Những gì ánh mắt đã dừng lại trên ${path}. Rê chuột lên tên cột để xem giải thích.`}
        span={8}
      >
        <Table
          head={[["element"], ["seenBy", true], ["dwell", true], ["ttff", true], ["click", true]]}
          rows={aois.map((a) => [a.label, pct(a.seenBy), `${a.dwell.toFixed(1)}s`, `${a.ttff.toFixed(1)}s`, a.clicks])}
          empty="Chưa có dữ liệu ánh mắt cho trang này"
        />
      </Card>
      <Card term="mostClicked" sub={`Trên ${path}, ${deviceName}`} span={4}>
        <BarList items={topClicks} />
      </Card>
    </div>
  );
}

/** The running total: the one block that ignores the range and the filters. */
function AllTime({ totals, timeZone }: { totals: Totals; timeZone: string }) {
  const since = totals.since
    ? new Date(totals.since).toLocaleDateString("vi-VN", { timeZone, day: "2-digit", month: "2-digit", year: "numeric" })
    : null;
  const stats: [GlossaryKey, number][] = [
    ["pageviews", totals.views],
    ["visits", totals.visits],
    ["visitors", totals.visitors],
  ];
  return (
    <section className="card all-time">
      <div>
        <h2>
          <Term k="allTime" />
        </h2>
        <p className="sub">{since ? `Từ ${since}, đã bỏ bot. Không đổi theo bộ lọc.` : "Chưa có lượt truy cập nào."}</p>
      </div>
      <dl>
        {stats.map(([term, value]) => (
          <div key={term}>
            <dt>
              <Term k={term} />
            </dt>
            <dd>{value.toLocaleString("vi-VN")}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Opens on this week, or on last week while this one has too few visits to say anything. */
function Findings({ weeks, timeZone }: { weeks: WeekFindings[]; timeZone: string }) {
  const [now, before] = weeks;
  const early = now.visits < MIN_VISITS && before.visits >= MIN_VISITS;
  const [shown, setShown] = useState<"now" | "before">(early ? "before" : "now");
  const week = shown === "now" ? now : before;
  const day = (t: number) => new Date(t).toLocaleDateString("vi-VN", { timeZone, day: "2-digit", month: "2-digit" });
  return (
    <Card
      term="findings"
      sub={`${day(week.from)} – ${day(week.to)}, ${week.visits} lượt truy cập. Làm mới vào mỗi thứ Hai, việc cần xử lý trước nằm trên cùng.`}
      span={12}
      aside={
        <Seg
          label="Tuần"
          value={shown}
          onChange={setShown}
          options={[
            ["now", "Tuần này"],
            ["before", "Tuần trước"],
          ]}
        />
      }
    >
      {week.items.length ? <Insights items={week.items} /> : <div className="empty">Không có vấn đề nào nổi bật trong tuần</div>}
    </Card>
  );
}

function OverviewTab({ data, findings, allTime }: { data: DashboardData; findings: WeekFindings[]; allTime: Totals }) {
  return (
    <>
      <AllTime totals={allTime} timeZone={data.timeZone} />
      <KpiGrid kpis={data.kpis} prev={data.prev} />
      <div className="dash-grid">
        <Findings weeks={findings} timeZone={data.timeZone} />
        <Card term="funnel" sub="Mỗi bước chỉ đếm những lượt đã qua mọi bước phía trên" span={8}>
          <Funnel steps={data.funnel} />
        </Card>
        <Card term="goals" sub="Tỉ lệ lượt truy cập đã làm mỗi việc ít nhất một lần" span={4}>
          <BarList items={data.goals.map((g) => ({ label: g.label, count: g.visits }))} total={data.kpis.visits} />
        </Card>
        <Card
          term="daily"
          sub="Người xem mới và người xem quay lại"
          span={8}
          aside={
            <div className="legend">
              <span>
                <i style={{ background: "var(--s1)" }} /> Mới
              </span>
              <span>
                <i style={{ background: "var(--s2)" }} /> Quay lại
              </span>
            </div>
          }
        >
          <DailyColumns days={data.daily} />
        </Card>
        <Card term="timeOnSite" sub="Thời gian hoạt động mỗi lượt" span={4}>
          <BarList items={data.durations} />
        </Card>
      </div>
    </>
  );
}

function JourneysTab({ data }: { data: DashboardData }) {
  return (
    <div className="dash-grid">
      <Card term="pages" sub="Rê chuột lên tên cột để xem mỗi chỉ số nghĩa là gì" span={12}>
        <Table
          head={[
            ["pagesCol"],
            ["views", true],
            ["avgTime", true],
            ["avgDepth", true],
            ["readToEnd", true],
            ["firstAction", true],
            ["rereads", true],
            ["exitRate", true],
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
      <Card term="landing" sub="Nơi lượt truy cập bắt đầu, và các lượt đó diễn ra thế nào" span={6}>
        <Table
          head={[["pagesCol"], ["visits", true], ["bounce", true], ["avgTime", true], ["contact", true]]}
          rows={data.entries.map((e) => [e.path, e.visits, pct(e.bounceRate), fmtDuration(e.avgActive), pct(e.contactRate)])}
        />
      </Card>
      <Card term="paths" sub="Bước tiếp theo phổ biến nhất từ mỗi trang" span={6}>
        <Table
          head={[["from"], ["to"], ["visits", true]]}
          rows={data.flows.map((f) => [f.from, f.to === "(exit)" ? <span className="muted">rời khỏi site</span> : f.to, f.count])}
        />
      </Card>
      <Card term="exitDepth" sub="Họ đang ở đâu trên trang cuối cùng khi rời đi" span={6}>
        <BarList items={data.exitDepth} />
      </Card>
      <Card term="lastHeading" sub="Trên trang họ rời đi" span={6}>
        <BarList items={data.exitHeadings} />
      </Card>
    </div>
  );
}

function FrictionTab({ data }: { data: DashboardData }) {
  const f = data.friction;
  const tiles: [GlossaryKey, number, string][] = [
    ["rage", f.rageBursts, "Chuỗi 3+ click vào một chỗ"],
    ["dead", f.deadClicks, "Click vào chữ hay ảnh không bấm được"],
    ["uturn", f.uturns, "Rời trang trong 5s để sang trang khác"],
    ["errorVisits", f.errorVisits, "Có lỗi script ở bất kỳ trang nào"],
  ];
  return (
    <>
      <div className="kpis" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        {tiles.map(([k, value, hint]) => (
          <div className="card kpi" key={k}>
            <div className="label">
              <Term k={k} />
            </div>
            <div className="value">{value}</div>
            <div className="hint">{hint}</div>
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <Card term="problemElements" sub="Nơi xảy ra rage click và dead click — xem vị trí trên Bản đồ chú ý" span={8}>
          <Table
            head={[["element"], ["pagesCol"], ["rage", true], ["dead", true]]}
            rows={f.elements.map((e) => [e.label, e.path, e.rage, e.dead])}
            empty="Không có rage click hay dead click nào"
          />
        </Card>
        <Card term="scriptErrors" sub="Thông báo gặp nhiều nhất" span={4}>
          <BarList items={f.errors} />
        </Card>
        <Card
          term="vitals"
          sub="Mức p75 cho mỗi trang. Rê chuột lên LCP, INP, CLS, TTFB để xem ý nghĩa và ngưỡng tốt / kém."
          span={12}
        >
          <Table
            head={[["pagesCol"], ["views", true], ["lcp", true], ["inp", true], ["cls", true], ["ttfb", true]]}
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
      <Card term="when" sub={`Lượt truy cập theo thứ và giờ, giờ ${tz}`} span={8}>
        <WeekGrid week={data.week} />
      </Card>
      <Card term="referrers" span={4}>
        <BarList items={data.referrers} />
      </Card>
      <Card term="countries" span={4}>
        <BarList items={data.countries} />
      </Card>
      <Card term="cities" sub="Dấu ~ là đoán từ múi giờ của trình duyệt" span={4}>
        <BarList items={data.cities} />
      </Card>
      <Card term="campaigns" sub="Từ link có gắn utm_source / medium / campaign" span={4}>
        <BarList items={data.campaigns} />
      </Card>
      <Card term="devices" span={4}>
        <BarList items={data.devices} />
      </Card>
      <Card term="browsers" span={4}>
        <BarList items={data.browsers} />
      </Card>
      <Card term="os" span={4}>
        <BarList items={data.os} />
      </Card>
      <Card term="width" sub="px, ở trang đầu của lượt truy cập" span={6}>
        <BarList items={data.screens} />
      </Card>
      <Card term="languages" sub="Ngôn ngữ của trình duyệt" span={6}>
        <BarList items={data.languages} />
      </Card>
    </div>
  );
}

const GOAL_SHORT: Record<string, string> = {
  "case-study": "xem case study",
  "case-study-read": "đọc case study",
  booking: "đặt lịch",
  email: "email",
  social: "mạng xã hội",
  resume: "resume",
};

type Names = Record<string, string>;

/** The name of a visit: its browser's, else its IP's. */
function nameOf(v: VisitRow, names: Names) {
  const own = names[`v:${v.vid}`];
  if (own) return { name: own, scope: "v" as const };
  const byIp = v.ip ? names[`ip:${v.ip}`] : undefined;
  if (byIp) return { name: byIp, scope: "ip" as const };
  return { name: "", scope: v.ip ? ("ip" as const) : ("v" as const) };
}

/** Name an IP or a browser in place: click, type, Enter. */
function NameCell({ visit, names, onSave }: { visit: VisitRow; names: Names; onSave: (key: string, name: string) => Promise<void> }) {
  const current = nameOf(visit, names);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(current.name);
  const [scope, setScope] = useState<"ip" | "v">(current.scope);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const key = scope === "ip" && visit.ip ? `ip:${visit.ip}` : `v:${visit.vid}`;
    setSaving(true);
    try {
      await onSave(key, draft);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className="name-cell">
        <div className="name-edit">
          <input
            autoFocus
            value={draft}
            maxLength={40}
            placeholder="Ví dụ: Mình, Anh Tuấn…"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") setEditing(false);
            }}
            aria-label="Tên"
          />
          <select value={scope} onChange={(e) => setScope(e.target.value as "ip" | "v")} aria-label="Đặt tên cho">
            {visit.ip ? <option value="ip">cho IP</option> : null}
            <option value="v">cho trình duyệt</option>
          </select>
          <button className="btn" onClick={save} disabled={saving}>
            Lưu
          </button>
        </div>
        <span className="ip">Để trống rồi Lưu để xoá tên · Esc để huỷ</span>
      </div>
    );
  }

  return (
    <div className="name-cell">
      <button
        className={`name-btn${current.name ? "" : " empty"}`}
        onClick={() => {
          setDraft(current.name);
          setScope(current.scope);
          setEditing(true);
        }}
        title="Bấm để đặt tên"
      >
        {current.name || "+ Đặt tên"}
      </button>
      <span className="ip">
        {visit.ip ? `IP #${visit.ip.slice(0, 6)}` : "IP chưa ghi"}
        {current.name ? ` · theo ${current.scope === "ip" ? "IP" : "trình duyệt"}` : ""}
      </span>
    </div>
  );
}

function VisitsTab({
  data,
  replay,
  setReplay,
  names,
  onSaveName,
}: {
  data: DashboardData;
  replay: string | null;
  setReplay: (sid: string | null) => void;
  names: Names;
  onSaveName: (key: string, name: string) => Promise<void>;
}) {
  return (
    <div className="dash-grid">
      {replay ? <Replay sid={replay} onClose={() => setReplay(null)} /> : null}
      <Card
        term="recent"
        sub="Mới nhất trước. Bấm vào ô Tên để đặt tên cho một IP hay trình duyệt; Phát lại để xem cách họ cuộn, rê chuột, bấm."
        span={12}
      >
        <Table
          head={[
            ["name"],
            ["whenCol"],
            ["location"],
            ["devices"],
            ["source"],
            ["time", true],
            ["pagesCol"],
            ["did"],
            ["friction"],
            ["leftAt"],
            ["replay"],
          ]}
          empty="Chưa có lượt truy cập nào. Mở site bằng một trình duyệt khác để thấy lượt mới xuất hiện."
          rows={data.recent.map((v) => [
            <NameCell key={v.sid} visit={v} names={names} onSave={onSaveName} />,
            <>
              {new Date(v.start).toLocaleString("vi-VN", {
                timeZone: data.timeZone,
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              <span className="pill">{v.n > 1 ? `lần ${v.n}` : "mới"}</span>
            </>,
            `${v.flag} ${v.location}`,
            <>
              {DEVICES[v.device] ?? v.device} <span className="muted">· {v.browser} · {v.os}</span>
            </>,
            v.ref || <span className="muted">Trực tiếp</span>,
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
              Phát lại
            </button>,
          ])}
        />
      </Card>
    </div>
  );
}

export function Dashboard({
  data,
  findings,
  allTime,
  ranges,
  names: initialNames,
}: {
  data: DashboardData;
  findings: WeekFindings[];
  allTime: Totals;
  ranges: number[];
  names: Names;
}) {
  const [section, setSection] = useState<Section>("overview");
  const [replay, setReplay] = useState<string | null>(null);
  const [names, setNames] = useState<Names>(initialNames);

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

  const saveName = async (key: string, name: string) => {
    const res = await fetch("/dashboard/names", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, name }),
    });
    if (!res.ok) throw new Error(`Không lưu được tên (${res.status})`);
    const saved = (await res.json()) as { key: string; name: string };
    setNames((all) => {
      const next = { ...all };
      if (saved.name) next[saved.key] = saved.name;
      else delete next[saved.key];
      return next;
    });
  };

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
  const rangeText = useMemo(() => {
    const d = (t: number) => new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
    return `${d(data.from)} – ${d(data.to)}`;
  }, [data.from, data.to]);
  const showingBots = data.filters.visitor === "bots";

  return (
    <main className="dash">
      <div className="dash-inner">
        <header className="dash-head">
          <div>
            <h1>Lượt truy cập portfolio</h1>
            <p>
              {rangeText} · giờ {tz} · so với {data.days} ngày trước đó
              {data.bots.count && !showingBots ? (
                <>
                  {" · "}
                  <span className="bot-note">
                    đã loại {data.bots.count} <Term k="bots">lượt bot</Term> (
                    <a href={href({ visitor: "bots" })}>xem</a>)
                  </span>
                </>
              ) : null}
            </p>
          </div>
          <div className="dash-head-actions">
            <a className="btn" href="/dashboard/guide">
              Hướng dẫn
            </a>
            <nav className="dash-tabs" aria-label="Khoảng thời gian">
              {ranges.map((d) => (
                <a key={d} href={href({ days: d })} aria-current={d === data.days ? "page" : undefined}>
                  {d} ngày
                </a>
              ))}
            </nav>
          </div>
        </header>

        {showingBots ? (
          <div className="card" style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center" }}>
            <span>
              Đang xem <b>{data.kpis.visits}</b> lượt bị coi là <Term k="bots">bot</Term> — không tính vào số liệu bình
              thường.{" "}
              <span className="bot-note">{data.bots.reasons.map((r) => `${r.label}: ${r.count}`).join(" · ")}</span>
            </span>
            <a className="btn" href={href({ visitor: "all" })}>
              Quay lại số liệu thật
            </a>
          </div>
        ) : null}

        <div className="dash-bar">
          <div className="dash-sections" role="tablist" aria-label="Các mục">
            {SECTIONS.map(([key, name]) => (
              <button key={key} role="tab" aria-selected={section === key} onClick={() => open(key)}>
                {name}
              </button>
            ))}
          </div>
          <div className="dash-filters">
            <select
              className="select"
              aria-label="Thiết bị"
              value={data.filters.device}
              onChange={(e) => (location.href = href({ device: e.target.value }))}
            >
              <option value="all">Mọi thiết bị</option>
              <option value="desktop">Máy tính</option>
              <option value="mobile">Điện thoại</option>
              <option value="tablet">Máy tính bảng</option>
            </select>
            <select
              className="select"
              aria-label="Người xem"
              value={data.filters.visitor}
              onChange={(e) => (location.href = href({ visitor: e.target.value }))}
            >
              <option value="all">Mọi người xem</option>
              <option value="new">Người xem mới</option>
              <option value="returning">Người xem quay lại</option>
              <option value="bots">Bot (đã loại)</option>
            </select>
            <a className="btn" href={exportHref("csv")}>
              Xuất CSV
            </a>
            <a className="btn" href={exportHref("json")}>
              JSON
            </a>
          </div>
        </div>

        {section === "overview" ? <OverviewTab data={data} findings={findings} allTime={allTime} /> : null}
        {section === "attention" ? <AttentionTab data={data} /> : null}
        {section === "journeys" ? <JourneysTab data={data} /> : null}
        {section === "friction" ? <FrictionTab data={data} /> : null}
        {section === "audience" ? <AudienceTab data={data} tz={tz} /> : null}
        {section === "visits" ? (
          <VisitsTab data={data} replay={replay} setReplay={setReplay} names={names} onSaveName={saveName} />
        ) : null}
      </div>
    </main>
  );
}
