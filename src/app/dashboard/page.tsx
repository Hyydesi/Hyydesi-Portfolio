import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { aggregate, weeklyFindings } from "@/lib/analytics/aggregate";
import { store, storeKind } from "@/lib/analytics/store";
import { totals } from "@/lib/analytics/totals";
import { site } from "@/data/site";
import "./dashboard.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lượt truy cập — Dashboard",
  robots: { index: false, follow: false },
};

const RANGES = [7, 30, 90];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; device?: string; visitor?: string }>;
}) {
  const params = await searchParams;
  const asked = Number(params.days);
  const days = RANGES.includes(asked) ? asked : 30;
  const filters = {
    device: ["desktop", "tablet", "mobile"].includes(params.device ?? "") ? params.device! : "all",
    visitor: ["new", "returning", "bots"].includes(params.visitor ?? "") ? params.visitor! : "all",
  };
  const to = Date.now();
  const span = days * 86_400_000;
  const from = to - span;

  const [sessions, previous, names] = await Promise.all([
    store.list(from, to),
    store.list(from - span, from - 1),
    store.names(),
  ]);

  const data = aggregate(sessions, previous, {
    days,
    from,
    to,
    timeZone: site.timeZone,
    storeKind,
    filters,
  });

  // The shortest range and the one before it already reach two weeks back,
  // which is what both of these need.
  const loaded = [...previous, ...sessions];
  const findings = weeklyFindings(loaded, { to, timeZone: site.timeZone, storeKind, filters });
  const allTime = await totals(loaded, from - span, to);

  return <Dashboard data={data} findings={findings} allTime={allTime} ranges={RANGES} names={names} />;
}
