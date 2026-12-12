import type { NextRequest } from "next/server";
import { BOT_REASONS, goalsOf, isCaseStudy, rageBursts, segment } from "@/lib/analytics/aggregate";
import { classifyBots } from "@/lib/analytics/bots";
import { store } from "@/lib/analytics/store";

/**
 * The raw data behind /dashboard, for analysis elsewhere: one row per page
 * view as CSV, or every visit in full as JSON. Behind the dashboard password.
 */

export const dynamic = "force-dynamic";

const COLUMNS = [
  "visit_id",
  "visitor_id",
  "visit_number",
  "visit_start",
  "device",
  "browser",
  "os",
  "country",
  "city",
  "time_zone",
  "language",
  "referrer",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "page_order",
  "path",
  "case_study",
  "opened_at",
  "active_s",
  "first_input_s",
  "max_scroll_pct",
  "exit_scroll_pct",
  "is_exit_page",
  "viewport",
  "clicks",
  "rage_clicks",
  "dead_clicks",
  "scroll_backs",
  "copies",
  "errors",
  "lcp_ms",
  "cls",
  "inp_ms",
  "ttfb_ms",
  "top_aoi",
  "visit_goals",
  "bot_reason",
] as const;

function cell(value: unknown) {
  if (value === undefined || value === null) return "";
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const days = Math.min(365, Math.max(1, Number(q.get("days")) || 30));
  const to = Date.now();
  const all = await store.list(to - days * 86_400_000, to);
  const bots = classifyBots(all);
  const sessions = segment(all, {
    device: q.get("device") ?? "all",
    visitor: q.get("visitor") ?? "all",
  });
  const stamp = new Date().toISOString().slice(0, 10);

  if (q.get("format") === "json") {
    return new Response(JSON.stringify(sessions), {
      headers: {
        "content-type": "application/json",
        "content-disposition": `attachment; filename="portfolio-visits-${stamp}.json"`,
      },
    });
  }

  const rows: string[] = [COLUMNS.join(",")];
  for (const s of sessions) {
    const pages = [...s.pages].sort((a, b) => a.t0 - b.t0);
    const goals = [...goalsOf(s)].join(" ");
    pages.forEach((p, i) => {
      const topAoi = [...(p.aoi ?? [])].sort((a, b) => b[1] - a[1])[0]?.[0];
      const row = [
        s.sid,
        s.vid,
        s.n,
        new Date(s.start).toISOString(),
        s.device,
        s.browser,
        s.os,
        s.geo.country,
        s.geo.city,
        s.tz,
        s.lang,
        s.ref || "direct",
        s.utm?.source,
        s.utm?.medium,
        s.utm?.campaign,
        i + 1,
        p.path,
        isCaseStudy(p.path) ? 1 : 0,
        new Date(p.t0).toISOString(),
        Math.round(p.active / 1000),
        p.firstInput === undefined ? "" : (p.firstInput / 1000).toFixed(1),
        Math.round(p.maxDepth * 100),
        Math.round(p.depth * 100),
        i === pages.length - 1 ? 1 : 0,
        `${p.vw}x${p.vh}`,
        p.clicks.length,
        rageBursts(p),
        p.clicks.filter((c) => (c[4] ?? 0) & 2).length,
        p.scrollBacks ?? 0,
        (p.copies ?? []).length,
        (p.errors ?? []).length,
        p.vitals?.lcp,
        p.vitals?.cls,
        p.vitals?.inp,
        p.vitals?.ttfb,
        topAoi,
        goals,
        bots.has(s.sid) ? BOT_REASONS[bots.get(s.sid)!] : "",
      ];
      rows.push(row.map(cell).join(","));
    });
  }

  return new Response(rows.join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="portfolio-pageviews-${stamp}.csv"`,
    },
  });
}
